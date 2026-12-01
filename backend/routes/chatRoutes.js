const express = require("express");
const router = express.Router();

const {
    getRideMessages,
    markMessagesAsRead,
    getUnreadMessageCounts
} = require("../controllers/chatController");

const authMiddleware = require("../middleware/authMiddleware");

// Get unread message counts
router.get(
    "/unread-counts",
    authMiddleware,
    getUnreadMessageCounts
);

// Get messages for a particular ride
router.get(
    "/:rideId",
    authMiddleware,
    getRideMessages
);

// Mark messages as read
router.patch(
    "/:rideId/read",
    authMiddleware,
    markMessagesAsRead
);

module.exports = router;