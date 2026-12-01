const crypto = require("crypto");

const Booking = require("../models/Booking");
const Ride = require("../models/Ride");
const Notification = require("../models/Notification");
const razorpay = require("../config/razorpay");

// =====================================
// HELPER: CREATE AND SEND NOTIFICATION
// =====================================

const createAndEmitNotification = async (req, notificationData) => {
    try {
        const notification = await Notification.create(notificationData);

        const io = req.app.get("io");

        if (io) {
            io.to(`user-${notificationData.recipient}`).emit(
                "new-notification",
                notification
            );
        }

        return notification;
    } catch (error) {
        console.error("Notification Error:", error.message);
        return null;
    }
};


// =====================================
// HELPER: RESTORE RESERVED SEATS
// =====================================

const restoreReservedSeats = async (booking) => {
    const updatedBooking = await Booking.findOneAndUpdate(
        {
            _id: booking._id,
            status: "pending",
            paymentStatus: { $in: ["pending", "failed"] }
        },
        {
            $set: {
                status: "cancelled",
                paymentStatus: "failed"
            }
        },
        {
            new: true
        }
    );

    if (!updatedBooking) {
        return false;
    }

    try {
        const ride = await Ride.findOneAndUpdate(
            {
                _id: updatedBooking.ride,
                status: { $in: ["available", "full"] }
            },
            {
                $inc: {
                    availableSeats: updatedBooking.seatsBooked
                },
                $set: {
                    status: "available"
                }
            },
            {
                new: true
            }
        );

        if (!ride) {
            // Revert the booking so the cleanup process can retry.
            await Booking.updateOne(
                {
                    _id: updatedBooking._id,
                    status: "cancelled",
                    paymentStatus: "failed"
                },
                {
                    $set: {
                        status: "pending",
                        paymentStatus: "pending"
                    }
                }
            );

            console.error(
                "Could not restore seats for booking:",
                updatedBooking._id
            );

            return false;
        }

        return true;

    } catch (error) {
        // Revert the booking so a later cleanup can retry.
        await Booking.updateOne(
            {
                _id: updatedBooking._id,
                status: "cancelled",
                paymentStatus: "failed"
            },
            {
                $set: {
                    status: "pending",
                    paymentStatus: "pending"
                }
            }
        );

        throw error;
    }
};


// =====================================
// 1. CREATE RAZORPAY ORDER
// =====================================

exports.bookRide = async (req, res) => {
    let booking;

    try {
        const { rideId, seatsBooked } = req.body;
        const passengerId = req.user.id;

        if (
            !rideId ||
            !Number.isInteger(seatsBooked) ||
            seatsBooked < 1
        ) {
            return res.status(400).json({
                message: "Please provide a valid ride ID and number of seats"
            });
        }

        const ride = await Ride.findById(rideId);

        if (!ride) {
            return res.status(404).json({
                message: "Ride not found"
            });
        }

        if (ride.driver.toString() === passengerId) {
            return res.status(400).json({
                message: "You cannot book your own ride"
            });
        }

        if (
            ride.status !== "available" ||
            ride.departureDate <= new Date()
        ) {
            return res.status(400).json({
                message: "This ride is not available"
            });
        }

        if (ride.availableSeats < seatsBooked) {
            return res.status(400).json({
                message: `Only ${ride.availableSeats} seats are available`
            });
        }

        const totalFare = ride.farePerSeat * seatsBooked;

        if (!Number.isFinite(totalFare) || totalFare <= 0) {
            return res.status(400).json({
                message: "Invalid ride fare"
            });
        }

        const amountInPaise = Math.round(totalFare * 100);

        const updatedRide = await Ride.findOneAndUpdate(
            {
                _id: rideId,
                status: "available",
                departureDate: { $gt: new Date() },
                availableSeats: { $gte: seatsBooked }
            },
            {
                $inc: {
                    availableSeats: -seatsBooked
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRide) {
            return res.status(409).json({
                message: "Seats are no longer available. Please try again."
            });
        }

        if (updatedRide.availableSeats === 0) {
            updatedRide.status = "full";
            await updatedRide.save();
        }

        booking = await Booking.create({
            ride: rideId,
            passenger: passengerId,
            seatsBooked,
            totalFare,
            status: "pending",
            paymentStatus: "pending",
            paymentMethod: "razorpay",
            paymentAmount: amountInPaise
        });

        const order = await razorpay.orders.create({
            amount: amountInPaise,
            currency: "INR",
            receipt: booking._id.toString(),
            notes: {
                bookingId: booking._id.toString(),
                rideId: rideId.toString(),
                passengerId: passengerId.toString()
            }
        });

        booking.razorpayOrderId = order.id;
        await booking.save();

        return res.status(201).json({
            message: "Payment order created successfully",
            bookingId: booking._id,
            order: {
                id: order.id,
                amount: order.amount,
                currency: order.currency
            },
            keyId: process.env.RAZORPAY_KEY_ID,
            totalFare
        });

    } catch (error) {
        console.error("Create Payment Order Error:", error);

        if (booking) {
            try {
                await restoreReservedSeats(booking);
            } catch (restoreError) {
                console.error("Seat Restoration Error:", restoreError);
            }
        }

        return res.status(500).json({
            message: "Failed to create payment order",
            error: error.message
        });
    }
};


// =====================================
// 2. VERIFY RAZORPAY PAYMENT
// =====================================

exports.verifyPayment = async (req, res) => {
    try {
        const {
            bookingId,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (
            !bookingId ||
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                message: "Payment verification details are incomplete"
            });
        }

        const booking = await Booking.findOne({
            _id: bookingId,
            passenger: req.user.id
        });

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        if (
            booking.status === "confirmed" &&
            booking.paymentStatus === "paid"
        ) {
            if (booking.razorpayPaymentId === razorpay_payment_id) {
                return res.status(200).json({
                    message: "Payment already verified",
                    booking
                });
            }

            return res.status(409).json({
                message: "This booking has already been paid"
            });
        }

        if (
            booking.status !== "pending" ||
            booking.paymentStatus !== "pending" ||
            booking.razorpayOrderId !== razorpay_order_id
        ) {
            return res.status(400).json({
                message: "Invalid or expired booking payment"
            });
        }

        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        const receivedSignature = Buffer.from(razorpay_signature, "hex");
        const expectedSignature = Buffer.from(generatedSignature, "hex");

        if (
            receivedSignature.length !== expectedSignature.length ||
            !crypto.timingSafeEqual(receivedSignature, expectedSignature)
        ) {
            return res.status(400).json({
                message: "Payment verification failed"
            });
        }

        const payment = await razorpay.payments.fetch(razorpay_payment_id);

        if (
            payment.order_id !== razorpay_order_id ||
            payment.status !== "captured" ||
            payment.amount !== booking.paymentAmount ||
            payment.currency !== "INR"
        ) {
            return res.status(400).json({
                message: "Payment details do not match the booking"
            });
        }

        const confirmedBooking = await Booking.findOneAndUpdate(
            {
                _id: booking._id,
                passenger: req.user.id,
                status: "pending",
                paymentStatus: "pending",
                razorpayOrderId: razorpay_order_id
            },
            {
                $set: {
                    status: "confirmed",
                    paymentStatus: "paid",
                    razorpayPaymentId: razorpay_payment_id,
                    paidAt: new Date()
                }
            },
            {
                new: true
            }
        );

        if (!confirmedBooking) {
            return res.status(409).json({
                message: "Booking could not be confirmed. Please contact support."
            });
        }

        const ride = await Ride.findById(confirmedBooking.ride);

        if (ride) {
            await createAndEmitNotification(req, {
                recipient: ride.driver,
                sender: req.user.id,
                type: "booking",
                title: "New Paid Ride Booking",
                message: `${confirmedBooking.seatsBooked} seat(s) have been booked and paid for your ride from ${ride.pickup} to ${ride.destination}.`,
                ride: ride._id,
                booking: confirmedBooking._id
            });
        }

        return res.status(200).json({
            message: "Payment successful and booking confirmed",
            booking: confirmedBooking
        });

    } catch (error) {
        console.error("Payment Verification Error:", error);

        return res.status(500).json({
            message: "Payment verification failed",
            error: error.message
        });
    }
};


// =====================================
// 3. HANDLE PAYMENT FAILURE / CLOSURE
// =====================================

exports.failPayment = async (req, res) => {
    try {
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.status(400).json({
                message: "Booking ID is required"
            });
        }

        const booking = await Booking.findOne({
            _id: bookingId,
            passenger: req.user.id
        });

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        if (
            booking.status === "confirmed" &&
            booking.paymentStatus === "paid"
        ) {
            return res.status(409).json({
                message: "Payment was already successful. Your booking is confirmed."
            });
        }

        if (
            booking.status !== "pending" ||
            booking.paymentStatus !== "pending"
        ) {
            return res.status(200).json({
                message: "This booking has already been processed"
            });
        }

        // Check Razorpay before releasing seats.
        // A captured payment must never be treated as a failed payment.
        if (booking.razorpayOrderId) {
            const orderPayments = await razorpay.orders.fetchPayments(
                booking.razorpayOrderId
            );

            const capturedPayment = orderPayments.items?.find(
                payment => payment.status === "captured"
            );

            if (capturedPayment) {
                return res.status(409).json({
                    message: "Payment has been captured. Please complete payment verification.",
                    paymentCaptured: true
                });
            }
        }

        const restored = await restoreReservedSeats(booking);

        if (!restored) {
            return res.status(409).json({
                message: "Unable to release seats right now. Automatic cleanup will retry."
            });
        }

        return res.status(200).json({
            message: "Payment cancelled or failed. Reserved seats have been released."
        });

    } catch (error) {
        console.error("Payment Failure Handling Error:", error);

        return res.status(500).json({
            message: "Unable to process payment cancellation",
            error: error.message
        });
    }
};


// =====================================
// 4. GET MY BOOKINGS
// =====================================

exports.getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({
            passenger: req.user.id
        })
            .populate({
                path: "ride",
                populate: {
                    path: "driver",
                    select: "fullName email phone"
                }
            })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Fetch Bookings Error:", error);

        return res.status(500).json({
            message: "Failed to fetch bookings"
        });
    }
};


// =====================================
// 5. CANCEL A BOOKING
// =====================================

exports.cancelBooking = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const passengerId = req.user.id;

        const booking = await Booking.findOne({
            _id: bookingId,
            passenger: passengerId,
            status: "confirmed",
            paymentStatus: "paid"
        });

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found or cannot be cancelled"
            });
        }

        const ride = await Ride.findById(booking.ride);

        if (!ride) {
            return res.status(404).json({
                message: "Associated ride not found"
            });
        }

        if (
            ride.departureDate <= new Date() ||
            ["completed", "cancelled"].includes(ride.status)
        ) {
            return res.status(400).json({
                message: "This ride can no longer be cancelled"
            });
        }

        const cancelledBooking = await Booking.findOneAndUpdate(
            {
                _id: bookingId,
                passenger: passengerId,
                status: "confirmed",
                paymentStatus: "paid"
            },
            {
                $set: {
                    status: "cancelled"
                }
            },
            {
                new: true
            }
        );

        if (!cancelledBooking) {
            return res.status(409).json({
                message: "Booking has already been updated"
            });
        }

        const updatedRide = await Ride.findOneAndUpdate(
            {
                _id: ride._id,
                status: {
                    $in: ["available", "full"]
                }
            },
            {
                $inc: {
                    availableSeats: booking.seatsBooked
                },
                $set: {
                    status: "available"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRide) {
            await Booking.updateOne(
                {
                    _id: bookingId,
                    status: "cancelled"
                },
                {
                    $set: {
                        status: "confirmed"
                    }
                }
            );

            return res.status(409).json({
                message: "Unable to restore ride seats"
            });
        }

        await createAndEmitNotification(req, {
            recipient: ride.driver,
            sender: passengerId,
            type: "booking_cancelled",
            title: "Booking Cancelled",
            message: `A passenger has cancelled ${booking.seatsBooked} seat(s) for your ride from ${ride.pickup} to ${ride.destination}.`,
            ride: ride._id,
            booking: booking._id
        });

        return res.status(200).json({
            message: "Booking cancelled successfully",
            restoredSeats: booking.seatsBooked,
            availableSeats: updatedRide.availableSeats,
            refundMessage: "Your booking is cancelled. If a refund is applicable, it must be processed separately."
        });

    } catch (error) {
        console.error("Cancel Booking Error:", error);

        return res.status(500).json({
            message: "Failed to cancel booking"
        });
    }
};


// =====================================
// 6. GET PASSENGERS FOR A PUBLISHED RIDE
// =====================================

exports.getRidePassengers = async (req, res) => {
    try {
        const { rideId } = req.params;

        const ride = await Ride.findOne({
            _id: rideId,
            driver: req.user.id
        });

        if (!ride) {
            return res.status(404).json({
                message: "Ride not found or you are not authorized"
            });
        }

        const bookings = await Booking.find({
            ride: rideId
        })
            .populate(
                "passenger",
                "fullName email phone role"
            )
            .sort({ createdAt: -1 });

        const confirmedBookings = bookings.filter(
            booking =>
                booking.status === "confirmed" &&
                booking.paymentStatus === "paid"
        );

        const totalSeatsBooked = confirmedBookings.reduce(
            (total, booking) => total + booking.seatsBooked,
            0
        );

        const totalFare = confirmedBookings.reduce(
            (total, booking) => total + booking.totalFare,
            0
        );

        return res.status(200).json({
            message: "Passengers fetched successfully",

            ride: {
                id: ride._id,
                pickup: ride.pickup,
                destination: ride.destination,
                departureDate: ride.departureDate,
                availableSeats: ride.availableSeats,
                status: ride.status
            },

            statistics: {
                totalBookings: bookings.length,
                confirmedBookings: confirmedBookings.length,
                totalSeatsBooked,
                totalFare
            },

            bookings
        });

    } catch (error) {
        console.error("Get Ride Passengers Error:", error);

        return res.status(500).json({
            message: "Failed to fetch passengers"
        });
    }
};


// =====================================
// 7. GET MY TOTAL MONEY SAVINGS
// =====================================

exports.getMySavings = async (req, res) => {
    try {
        const bookings = await Booking.find({
            passenger: req.user.id,
            status: "completed",
            paymentStatus: "paid"
        }).populate({
            path: "ride",
            select: "farePerSeat individualTravelCost pickup destination departureDate"
        });

        let totalSavings = 0;

        const savingsDetails = bookings.map((booking) => {
            const ride = booking.ride;

            if (!ride) {
                return null;
            }

            const individualCost = Number(ride.individualTravelCost);
            const sharedFare = Number(ride.farePerSeat);

            if (
                !Number.isFinite(individualCost) ||
                !Number.isFinite(sharedFare)
            ) {
                return null;
            }

            const savingPerSeat = Math.max(
                0,
                individualCost - sharedFare
            );

            const bookingSavings =
                savingPerSeat * booking.seatsBooked;

            totalSavings += bookingSavings;

            return {
                bookingId: booking._id,
                pickup: ride.pickup,
                destination: ride.destination,
                departureDate: ride.departureDate,
                seatsBooked: booking.seatsBooked,
                individualTravelCost: individualCost,
                sharedFare,
                moneySaved: bookingSavings
            };
        }).filter(Boolean);

        return res.status(200).json({
            message: "Savings calculated successfully",
            totalSavings,
            totalCompletedBookings: savingsDetails.length,
            savingsDetails
        });

    } catch (error) {
        console.error("Get Savings Error:", error);

        return res.status(500).json({
            message: "Failed to calculate money savings"
        });
    }
};  