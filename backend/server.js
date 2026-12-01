const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const path = require("path");

dotenv.config();

const connectDB = require("./config/db");

const Ride = require("./models/Ride");
const Booking = require("./models/Booking");
const Notification = require("./models/Notification");
const SOSAlert = require("./models/SOSAlert");
const User = require("./models/User");
const ChatMessage = require("./models/ChatMessage");


const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json());

// Serve uploaded profile pictures
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// ==========================================
// API ROUTES
// ==========================================

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/profile", require("./routes/profileRoutes"));
app.use("/api/rides", require("./routes/rideRoutes"));
app.use("/api/bookings", require("./routes/bookingRoutes"));
app.use("/api/reviews", require("./routes/reviewRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/chat", require("./routes/chatRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
// ==========================================
// HOME API
// ==========================================

app.get("/", (req, res) => {
    res.send("Welcome to SAHA YATRA API");
});

// ==========================================
// AUTOMATIC CLEANUP OF EXPIRED BOOKINGS
// ==========================================

const cleanupExpiredBookings = async () => {
    try {
        const expirationTime = new Date(Date.now() - 15 * 60 * 1000);

        const expiredBookings = await Booking.find({
            status: "pending",
            paymentStatus: "pending",
            createdAt: { $lt: expirationTime }
        }).select("_id ride seatsBooked");

        for (const booking of expiredBookings) {
            try {
                const expiredBooking = await Booking.findOneAndUpdate(
                    {
                        _id: booking._id,
                        status: "pending",
                        paymentStatus: "pending"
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

                if (!expiredBooking) {
                    continue;
                }

                await Ride.findByIdAndUpdate(
                    expiredBooking.ride,
                    {
                        $inc: {
                            availableSeats: expiredBooking.seatsBooked
                        },
                        $set: {
                            status: "available"
                        }
                    }
                );

                console.log(
                    `Expired booking ${expiredBooking._id}: ${expiredBooking.seatsBooked} seat(s) released`
                );

            } catch (bookingError) {
                console.error(
                    `Cleanup failed for booking ${booking._id}:`,
                    bookingError.message
                );
            }
        }

    } catch (error) {
        console.error(
            "Expired booking cleanup error:",
            error.message
        );
    }
};

// ==========================================
// CREATE HTTP SERVER
// ==========================================

const server = http.createServer(app);

// ==========================================
// SOCKET.IO SETUP
// ==========================================

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

app.set("io", io);

// ==========================================
// SOCKET.IO AUTHENTICATION
// ==========================================

io.use((socket, next) => {
    try {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error("Authentication required"));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        socket.userId = decoded.id;

        if (!socket.userId) {
            return next(new Error("Invalid authentication token"));
        }

        next();

    } catch (error) {
        next(new Error("Invalid or expired token"));
    }
});

// ==========================================
// SOCKET.IO CONNECTION
// ==========================================

io.on("connection", (socket) => {

    console.log("Authenticated user connected:", socket.userId);

    // ======================================
    // 1. JOIN PERSONAL NOTIFICATION ROOM
    // ======================================

    const userRoom = `user-${socket.userId}`;

    socket.join(userRoom);

    console.log(`User ${socket.userId} joined notification room`);

    // ======================================
    // 2. JOIN A RIDE ROOM
    // ======================================

    socket.on("join-ride", async (rideId, callback) => {
        try {
            const ride = await Ride.findById(rideId);

            if (!ride) {
                return callback?.({
                    success: false,
                    message: "Ride not found"
                });
            }

            if (["completed", "cancelled"].includes(ride.status)) {
                return callback?.({
                    success: false,
                    message: "This ride is no longer active"
                });
            }

            const isDriver =
                ride.driver.toString() === socket.userId.toString();

            const isPassenger = await Booking.exists({
                ride: rideId,
                passenger: socket.userId,
                status: "confirmed"
            });

            if (!isDriver && !isPassenger) {
                return callback?.({
                    success: false,
                    message: "You are not authorized to access this ride"
                });
            }

            socket.join(`ride-${rideId}`);

            socket.data.rideId = rideId;
            socket.data.isDriver = isDriver;

            callback?.({
                success: true,
                message: "Successfully joined ride",
                isDriver,
                isPassenger: Boolean(isPassenger),
                liveStatus: ride.liveStatus,
                currentLocation: ride.currentLocation
            });

        } catch (error) {
            console.error("Join ride error:", error);

            callback?.({
                success: false,
                message: "Unable to join ride"
            });
        }
    });

    // ======================================
    // 3. USER TYPING INDICATOR
    // ======================================

    socket.on("typing", (data) => {
        try {
            const { rideId } = data || {};

            // Only allow typing events for a ride the user has joined.
            if (
                !rideId ||
                !socket.data.rideId ||
                socket.data.rideId.toString() !== rideId.toString()
            ) {
                return;
            }

            // Notify other participants, not the typing user's own socket.
            socket.to(`ride-${rideId}`).emit("user-typing", {
                rideId,
                userId: socket.userId
            });

        } catch (error) {
            console.error("Typing event error:", error);
        }
    });

    // ======================================
    // 4. USER STOPPED TYPING
    // ======================================

    socket.on("stop-typing", (data) => {
        try {
            const { rideId } = data || {};

            if (
                !rideId ||
                !socket.data.rideId ||
                socket.data.rideId.toString() !== rideId.toString()
            ) {
                return;
            }

            socket.to(`ride-${rideId}`).emit("user-stopped-typing", {
                rideId,
                userId: socket.userId
            });

        } catch (error) {
            console.error("Stop typing event error:", error);
        }
    });

    // ======================================
    // 5. REAL-TIME CHAT MESSAGE
    // ======================================

    socket.on("send-chat-message", async (data, callback) => {
        try {
            const { rideId, message } = data || {};

            if (!rideId) {
                return callback?.({
                    success: false,
                    message: "Ride ID is required"
                });
            }

            if (
                socket.data.rideId?.toString() !== rideId.toString()
            ) {
                return callback?.({
                    success: false,
                    message: "Join the ride before sending messages"
                });
            }

            if (
                typeof message !== "string" ||
                !message.trim()
            ) {
                return callback?.({
                    success: false,
                    message: "Message cannot be empty"
                });
            }

            const cleanMessage = message.trim();

            if (cleanMessage.length > 2000) {
                return callback?.({
                    success: false,
                    message: "Message cannot exceed 2000 characters"
                });
            }

            const ride = await Ride.findById(rideId);

            if (!ride) {
                return callback?.({
                    success: false,
                    message: "Ride not found"
                });
            }

            if (["completed", "cancelled"].includes(ride.status)) {
                return callback?.({
                    success: false,
                    message: "Chat is unavailable for this ride"
                });
            }

            const isDriver =
                ride.driver.toString() === socket.userId.toString();

            const isPassenger = await Booking.exists({
                ride: rideId,
                passenger: socket.userId,
                status: "confirmed"
            });

            if (!isDriver && !isPassenger) {
                return callback?.({
                    success: false,
                    message: "You are not authorized to send messages"
                });
            }

            const savedMessage = await ChatMessage.create({
                ride: rideId,
                sender: socket.userId,
                message: cleanMessage,
                readBy: [socket.userId]
            });

            const populatedMessage = await ChatMessage.findById(
                savedMessage._id
            ).populate("sender", "fullName role");

            io.to(`ride-${rideId}`).emit(
                "new-chat-message",
                populatedMessage
            );

            callback?.({
                success: true,
                message: "Message sent successfully",
                chatMessage: populatedMessage
            });

        } catch (error) {
            console.error("Send chat message error:", error);

            callback?.({
                success: false,
                message: "Unable to send chat message"
            });
        }
    });

    // ======================================
    // 6. DRIVER STARTS LIVE TRACKING
    // ======================================

    socket.on("start-ride", async (rideId, callback) => {
        try {
            const ride = await Ride.findOne({
                _id: rideId,
                driver: socket.userId
            });

            if (!ride) {
                return callback?.({
                    success: false,
                    message: "Ride not found or unauthorized"
                });
            }

            if (
                ["completed", "cancelled"].includes(ride.status) ||
                ride.liveStatus === "ended"
            ) {
                return callback?.({
                    success: false,
                    message: "This ride cannot be started"
                });
            }

            const alreadyLive = ride.liveStatus === "live";

            ride.liveStatus = "live";
            await ride.save();

            socket.join(`ride-${rideId}`);

            socket.data.rideId = rideId;
            socket.data.isDriver = true;

            io.to(`ride-${rideId}`).emit("ride-started", {
                rideId,
                liveStatus: "live"
            });

            if (!alreadyLive) {
                try {
                    const confirmedBookings = await Booking.find({
                        ride: rideId,
                        status: "confirmed"
                    }).select("_id passenger");

                    if (confirmedBookings.length > 0) {
                        const notificationData = confirmedBookings.map(
                            (booking) => ({
                                recipient: booking.passenger,
                                sender: socket.userId,
                                type: "ride_started",
                                title: "Ride Started",
                                message: `Your ride from ${ride.pickup} to ${ride.destination} has started. You can now track your ride live.`,
                                ride: ride._id,
                                booking: booking._id
                            })
                        );

                        const savedNotifications =
                            await Notification.insertMany(notificationData);

                        savedNotifications.forEach((notification) => {
                            io.to(`user-${notification.recipient}`).emit(
                                "new-notification",
                                notification
                            );
                        });

                        console.log(
                            `${savedNotifications.length} ride-started notifications sent`
                        );
                    }

                } catch (notificationError) {
                    console.error(
                        "Ride Started Notification Error:",
                        notificationError.message
                    );
                }
            }

            callback?.({
                success: true,
                message: "Live tracking started"
            });

        } catch (error) {
            console.error("Start ride error:", error);

            callback?.({
                success: false,
                message: "Unable to start live tracking"
            });
        }
    });

    // ======================================
    // 7. DRIVER SENDS LOCATION UPDATES
    // ======================================

    socket.on("update-location", async (data, callback) => {
        try {
            const {
                rideId,
                latitude,
                longitude
            } = data || {};

            if (
                !rideId ||
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180
            ) {
                return callback?.({
                    success: false,
                    message: "Invalid location data"
                });
            }

            if (
                socket.data.rideId !== rideId ||
                socket.data.isDriver !== true
            ) {
                return callback?.({
                    success: false,
                    message: "You are not authorized to update this location"
                });
            }

            const ride = await Ride.findOneAndUpdate(
                {
                    _id: rideId,
                    driver: socket.userId,
                    liveStatus: "live",
                    status: {
                        $nin: ["completed", "cancelled"]
                    }
                },
                {
                    $set: {
                        "currentLocation.latitude": latitude,
                        "currentLocation.longitude": longitude,
                        "currentLocation.updatedAt": new Date()
                    }
                },
                {
                    new: true
                }
            );

            if (!ride) {
                return callback?.({
                    success: false,
                    message: "Ride is not live or does not exist"
                });
            }

            const locationData = {
                rideId,
                latitude,
                longitude,
                updatedAt: ride.currentLocation.updatedAt
            };

            io.to(`ride-${rideId}`).emit(
                "location-updated",
                locationData
            );

            callback?.({
                success: true,
                message: "Location updated"
            });

        } catch (error) {
            console.error("Location update error:", error);

            callback?.({
                success: false,
                message: "Unable to update location"
            });
        }
    });

    // ======================================
    // 8. EMERGENCY SOS ALERT
    // ======================================

    socket.on("send-sos", async (data, callback) => {
        try {
            const {
                rideId,
                message,
                latitude,
                longitude
            } = data || {};

            if (!rideId) {
                return callback?.({
                    success: false,
                    message: "Ride ID is required"
                });
            }

            if (socket.data.rideId !== rideId) {
                return callback?.({
                    success: false,
                    message: "Join the ride before sending an SOS"
                });
            }

            const hasLatitude = latitude !== undefined && latitude !== null;
            const hasLongitude = longitude !== undefined && longitude !== null;

            if (
                hasLatitude !== hasLongitude ||
                (hasLatitude && (
                    !Number.isFinite(latitude) ||
                    !Number.isFinite(longitude) ||
                    latitude < -90 ||
                    latitude > 90 ||
                    longitude < -180 ||
                    longitude > 180
                ))
            ) {
                return callback?.({
                    success: false,
                    message: "Invalid GPS coordinates"
                });
            }

            const ride = await Ride.findOne({
                _id: rideId,
                liveStatus: "live",
                status: {
                    $nin: ["completed", "cancelled"]
                }
            });

            if (!ride) {
                return callback?.({
                    success: false,
                    message: "SOS is available only during an active ride"
                });
            }

            const isDriver =
                ride.driver.toString() === socket.userId.toString();

            const isPassenger = await Booking.exists({
                ride: rideId,
                passenger: socket.userId,
                status: "confirmed"
            });

            if (!isDriver && !isPassenger) {
                return callback?.({
                    success: false,
                    message: "You are not authorized to send SOS for this ride"
                });
            }

            const emergencyMessage =
                typeof message === "string" && message.trim()
                    ? message.trim().slice(0, 300)
                    : "Emergency! I need help.";

            const sender = await User.findById(socket.userId).select(
                "emergencyContactName emergencyContactPhone emergencyContactRelation"
            );

            const emergencyContact = sender?.emergencyContactPhone
                ? {
                    name: sender.emergencyContactName || "",
                    phone: sender.emergencyContactPhone,
                    relation: sender.emergencyContactRelation || ""
                }
                : null;

            const sosAlert = await SOSAlert.create({
                ride: ride._id,
                sender: socket.userId,
                senderRole: isDriver ? "driver" : "passenger",
                message: emergencyMessage,
                location: {
                    latitude: hasLatitude ? latitude : null,
                    longitude: hasLongitude ? longitude : null
                },
                status: "active"
            });

            const alertPayload = {
                _id: sosAlert._id,
                rideId: ride._id,
                sender: socket.userId,
                senderRole: sosAlert.senderRole,
                message: sosAlert.message,
                location: sosAlert.location,
                emergencyContact,
                status: sosAlert.status,
                createdAt: sosAlert.createdAt
            };

            io.to(`ride-${rideId}`).emit(
                "sos-received",
                alertPayload
            );

            console.log(
                `SOS ALERT: ${socket.userId} sent an emergency alert for ride ${rideId}`
            );

            callback?.({
                success: true,
                message: "Emergency alert sent successfully",
                alert: alertPayload
            });

        } catch (error) {
            console.error("SOS Error:", error);

            callback?.({
                success: false,
                message: "Failed to send emergency alert"
            });
        }
    });

    // ======================================
    // 9. DRIVER ENDS LIVE TRACKING
    // ======================================

    socket.on("end-ride", async (rideId, callback) => {
        try {
            const ride = await Ride.findOne({
                _id: rideId,
                driver: socket.userId
            });

            if (!ride) {
                return callback?.({
                    success: false,
                    message: "Ride not found or unauthorized"
                });
            }

            if (ride.liveStatus !== "live") {
                return callback?.({
                    success: false,
                    message: "Live tracking is not active"
                });
            }

            ride.liveStatus = "ended";
            await ride.save();

            io.to(`ride-${rideId}`).emit("ride-ended", {
                rideId,
                liveStatus: "ended"
            });

            callback?.({
                success: true,
                message: "Live tracking ended"
            });

        } catch (error) {
            console.error("End ride error:", error);

            callback?.({
                success: false,
                message: "Unable to end live tracking"
            });
        }
    });

    // ======================================
    // 10. DISCONNECT
    // ======================================

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.userId);
    });

});

// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        await cleanupExpiredBookings();

        setInterval(() => {
            cleanupExpiredBookings();
        }, 60 * 1000);

        server.listen(PORT, () => {
            console.log(`SAHA YATRA running on port ${PORT}`);
            console.log("Unpaid booking cleanup is active.");
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error.message
        );

        process.exit(1);
    }
};

startServer();