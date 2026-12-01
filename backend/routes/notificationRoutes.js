const express = require("express");
const router = express.Router();

const {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification
} = require("../controllers/notificationController");

const authMiddleware = require("../middleware/authMiddleware");

// =====================================
// GET MY NOTIFICATIONS
// =====================================

router.get(
    "/",
    authMiddleware,
    getMyNotifications
);

// =====================================
// MARK ONE NOTIFICATION AS READ
// =====================================

router.patch(
    "/read/:notificationId",
    authMiddleware,
    markNotificationAsRead
);

// =====================================
// MARK ALL NOTIFICATIONS AS READ
// =====================================

router.patch(
    "/read-all",
    authMiddleware,
    markAllNotificationsAsRead
);

// =====================================
// DELETE NOTIFICATION
// =====================================

router.delete(
    "/:notificationId",
    authMiddleware,
    deleteNotification
);

module.exports = router;