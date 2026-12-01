const Ride = require("../models/Ride");
const Booking = require("../models/Booking");
const Notification = require("../models/Notification");

// ==========================================
// HELPER: CREATE AND SEND NOTIFICATION
// ==========================================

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


// ==========================================
// HELPER: VALIDATE GPS COORDINATES
// ==========================================

const isValidCoordinate = (value, min, max) => {
    if (
        value === undefined ||
        value === null ||
        value === ""
    ) {
        return false;
    }

    const coordinate = Number(value);

    return (
        Number.isFinite(coordinate) &&
        coordinate >= min &&
        coordinate <= max
    );
};


// ==========================================
// 1. PUBLISH A NEW RIDE
// ==========================================

exports.publishRide = async (req, res) => {
    try {
        const {
            pickup,
            destination,
            departureDate,
            availableSeats,
            vehicle,
            farePerSeat,
            individualTravelCost,
            description,
            pickupLatitude,
            pickupLongitude,
            destinationLatitude,
            destinationLongitude
        } = req.body;

        if (
            !pickup?.trim() ||
            !destination?.trim() ||
            !departureDate ||
            availableSeats === undefined ||
            !vehicle?.trim() ||
            farePerSeat === undefined ||
            individualTravelCost === undefined
        ) {
            return res.status(400).json({
                message: "Please provide all required fields"
            });
        }

        // Validate pickup coordinates
        if (
            !isValidCoordinate(pickupLatitude, -90, 90) ||
            !isValidCoordinate(pickupLongitude, -180, 180)
        ) {
            return res.status(400).json({
                message: "Please provide valid pickup coordinates"
            });
        }

        // Validate destination coordinates
        if (
            !isValidCoordinate(destinationLatitude, -90, 90) ||
            !isValidCoordinate(destinationLongitude, -180, 180)
        ) {
            return res.status(400).json({
                message: "Please provide valid destination coordinates"
            });
        }

        const rideDate = new Date(departureDate);

        if (
            Number.isNaN(rideDate.getTime()) ||
            rideDate <= new Date()
        ) {
            return res.status(400).json({
                message: "Departure date must be in the future"
            });
        }

        const seats = Number(availableSeats);

        if (!Number.isInteger(seats) || seats < 1 || seats > 7) {
            return res.status(400).json({
                message: "Available seats must be between 1 and 7"
            });
        }

        const fare = Number(farePerSeat);

        if (!Number.isFinite(fare) || fare < 0) {
            return res.status(400).json({
                message: "Please enter a valid fare"
            });
        }

        const individualCost = Number(individualTravelCost);

        if (
            !Number.isFinite(individualCost) ||
            individualCost < 0
        ) {
            return res.status(400).json({
                message: "Please enter a valid individual travel cost"
            });
        }

        if (individualCost < fare) {
            return res.status(400).json({
                message: "Individual travel cost should not be lower than the shared ride fare"
            });
        }

        const ride = await Ride.create({
            driver: req.user.id,

            pickup: pickup.trim(),
            destination: destination.trim(),

            // HGTC-RM pickup coordinates
            pickupLatitude: Number(pickupLatitude),
            pickupLongitude: Number(pickupLongitude),

            // HGTC-RM destination coordinates
            destinationLatitude: Number(destinationLatitude),
            destinationLongitude: Number(destinationLongitude),

            departureDate: rideDate,
            availableSeats: seats,
            vehicle: vehicle.trim(),
            farePerSeat: fare,
            individualTravelCost: individualCost,
            description: description || "",
            status: "available"
        });

        return res.status(201).json({
            message: "Ride published successfully",
            ride
        });

    } catch (error) {
        console.error("Publish Ride Error:", error);

        return res.status(500).json({
            message: "Failed to publish ride"
        });
    }
};


// ==========================================
// 2. GET ALL AVAILABLE RIDES
// ==========================================

exports.getAllRides = async (req, res) => {
    try {
        const rides = await Ride.find({
            status: "available",
            availableSeats: { $gt: 0 },
            departureDate: { $gt: new Date() }
        })
            .populate("driver", "fullName email phone role")
            .sort({ departureDate: 1 });

        return res.status(200).json({
            count: rides.length,
            rides
        });

    } catch (error) {
        console.error("Get All Rides Error:", error);

        return res.status(500).json({
            message: "Failed to fetch available rides"
        });
    }
};


// ==========================================
// 3. GET MY PUBLISHED RIDES
// ==========================================

exports.getMyRides = async (req, res) => {
    try {
        const rides = await Ride.find({
            driver: req.user.id
        })
            .populate("driver", "fullName email phone role")
            .sort({ departureDate: 1 });

        return res.status(200).json({
            count: rides.length,
            rides
        });

    } catch (error) {
        console.error("Get My Rides Error:", error);

        return res.status(500).json({
            message: "Failed to fetch your published rides"
        });
    }
};


// ==========================================
// 4. CANCEL A PUBLISHED RIDE
// ==========================================

exports.cancelRide = async (req, res) => {
    try {
        const { rideId } = req.params;

        // Get confirmed passengers before cancelling bookings
        const confirmedBookings = await Booking.find({
            ride: rideId,
            status: "confirmed"
        }).select("passenger");

        const ride = await Ride.findOneAndUpdate(
            {
                _id: rideId,
                driver: req.user.id,
                status: { $in: ["available", "full"] },
                departureDate: { $gt: new Date() }
            },
            {
                $set: {
                    status: "cancelled",
                    liveStatus: "ended"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!ride) {
            return res.status(404).json({
                message: "Ride not found, already cancelled, or cannot be cancelled"
            });
        }

        const bookingResult = await Booking.updateMany(
            {
                ride: ride._id,
                status: "confirmed"
            },
            {
                $set: { status: "cancelled" }
            }
        );

        // Notify every confirmed passenger
        await Promise.all(
            confirmedBookings.map((booking) =>
                createAndEmitNotification(req, {
                    recipient: booking.passenger,
                    sender: req.user.id,
                    type: "ride_cancelled",
                    title: "Ride Cancelled",
                    message: `Your ride from ${ride.pickup} to ${ride.destination} has been cancelled by the driver.`,
                    ride: ride._id,
                    booking: null
                })
            )
        );

        return res.status(200).json({
            message: "Ride cancelled successfully",
            ride,
            cancelledBookings: bookingResult.modifiedCount
        });

    } catch (error) {
        console.error("Cancel Ride Error:", error);

        return res.status(500).json({
            message: "Failed to cancel ride"
        });
    }
};


// ==========================================
// 5. COMPLETE A RIDE
// ==========================================

exports.completeRide = async (req, res) => {
    try {
        const { rideId } = req.params;

        // Get confirmed passengers before completing bookings
        const confirmedBookings = await Booking.find({
            ride: rideId,
            status: "confirmed"
        }).select("passenger");

        const ride = await Ride.findOneAndUpdate(
            {
                _id: rideId,
                driver: req.user.id,
                status: { $in: ["available", "full"] },
                departureDate: { $lte: new Date() }
            },
            {
                $set: {
                    status: "completed",
                    liveStatus: "ended"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!ride) {
            return res.status(400).json({
                message: "Ride cannot be completed. Check ride ownership, departure time, and ride status."
            });
        }

        const bookingResult = await Booking.updateMany(
            {
                ride: ride._id,
                status: "confirmed"
            },
            {
                $set: {
                    status: "completed"
                }
            }
        );

        // Notify every confirmed passenger
        await Promise.all(
            confirmedBookings.map((booking) =>
                createAndEmitNotification(req, {
                    recipient: booking.passenger,
                    sender: req.user.id,
                    type: "ride_completed",
                    title: "Ride Completed",
                    message: `Your ride from ${ride.pickup} to ${ride.destination} has been marked as completed.`,
                    ride: ride._id,
                    booking: null
                })
            )
        );

        return res.status(200).json({
            message: "Ride completed successfully",
            ride,
            completedBookings: bookingResult.modifiedCount
        });

    } catch (error) {
        console.error("Complete Ride Error:", error);

        return res.status(500).json({
            message: "Failed to complete ride"
        });
    }
};