const mongoose = require("mongoose");
const ChatMessage = require("../models/ChatMessage");
const Ride = require("../models/Ride");
const Booking = require("../models/Booking");

// Check whether the user is allowed to access a ride chat
const verifyRideParticipant = async (rideId, userId) => {
    const ride = await Ride.findById(rideId);

    if (!ride) {
        return {
            authorized: false,
            message: "Ride not found"
        };
    }

    if (["cancelled", "completed"].includes(ride.status)) {
        return {
            authorized: false,
            message: "Chat is unavailable for this ride"
        };
    }

    const isDriver =
        ride.driver.toString() === userId.toString();

    const isPassenger = await Booking.exists({
        ride: rideId,
        passenger: userId,
        status: "confirmed"
    });

    return {
        authorized: isDriver || Boolean(isPassenger),
        message: "You are not authorized to access this chat",
        ride
    };
};

// Get chat messages for a ride
exports.getRideMessages = async (req, res) => {
    try {
        const { rideId } = req.params;

        const access = await verifyRideParticipant(
            rideId,
            req.user.id
        );

        if (!access.authorized) {
            return res.status(403).json({
                message: access.message
            });
        }

        const messages = await ChatMessage.find({
            ride: rideId
        })
            .populate("sender", "fullName role")
            .sort({ createdAt: 1 })
            .limit(200);

        res.status(200).json({
            messages
        });

    } catch (error) {
        console.error("Get chat messages error:", error);

        res.status(500).json({
            message: "Unable to fetch chat messages"
        });
    }
};

// Mark messages as read
exports.markMessagesAsRead = async (req, res) => {
    try {
        const { rideId } = req.params;
        const userId = req.user.id;

        const access = await verifyRideParticipant(
            rideId,
            userId
        );

        if (!access.authorized) {
            return res.status(403).json({
                message: access.message
            });
        }

        // Find messages sent by other participants that this user
        // has not read yet.
        const unreadMessages = await ChatMessage.find({
            ride: rideId,
            sender: { $ne: userId },
            readBy: { $ne: userId }
        }).select("_id");

        const messageIds = unreadMessages.map(
            message => message._id
        );

        if (messageIds.length > 0) {
            await ChatMessage.updateMany(
                {
                    _id: { $in: messageIds }
                },
                {
                    $addToSet: {
                        readBy: userId
                    }
                }
            );

            // Notify everyone in this ride that these messages
            // have been seen by another participant.
            const io = req.app.get("io");

            if (io) {
                io.to(`ride-${rideId}`).emit("messages-seen", {
                    rideId,
                    messageIds,
                    readerId: userId
                });
            }
        }

        res.status(200).json({
            message: "Messages marked as read",
            messageIds
        });

    } catch (error) {
        console.error("Mark messages read error:", error);

        res.status(500).json({
            message: "Unable to mark messages as read"
        });
    }
};

// Get unread message counts for the logged-in user
exports.getUnreadMessageCounts = async (req, res) => {
    try {
        const userId = new mongoose.Types.ObjectId(req.user.id);

        // Find rides where the user is the driver
        const driverRideIds = await Ride.find({
            driver: userId
        }).distinct("_id");

        // Find rides where the user is a confirmed passenger
        const passengerRideIds = await Booking.distinct("ride", {
            passenger: userId,
            status: "confirmed"
        });

        // Combine driver and passenger ride IDs
        const rideIdStrings = [
            ...new Set([
                ...driverRideIds.map(id => id.toString()),
                ...passengerRideIds.map(id => id.toString())
            ])
        ];

        const rideIds = rideIdStrings.map(
            id => new mongoose.Types.ObjectId(id)
        );

        // Count unread messages for each ride
        const unreadCounts = await ChatMessage.aggregate([
            {
                $match: {
                    ride: { $in: rideIds },
                    sender: { $ne: userId },
                    readBy: { $ne: userId }
                }
            },
            {
                $group: {
                    _id: "$ride",
                    count: { $sum: 1 }
                }
            }
        ]);

        const totalUnread = unreadCounts.reduce(
            (total, item) => total + item.count,
            0
        );

        res.status(200).json({
            totalUnread,
            unreadCounts
        });

    } catch (error) {
        console.error("Unread message count error:", error);

        res.status(500).json({
            message: "Unable to fetch unread message counts"
        });
    }
};