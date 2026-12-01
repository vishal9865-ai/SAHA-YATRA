const Notification = require("../models/Notification");

// =====================================
// 1. GET MY NOTIFICATIONS
// =====================================

exports.getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user.id
        })
            .populate("sender", "fullName")
            .sort({ createdAt: -1 })
            .limit(50);

        const unreadCount = await Notification.countDocuments({
            recipient: req.user.id,
            isRead: false
        });

        return res.status(200).json({
            message: "Notifications fetched successfully",
            unreadCount,
            totalNotifications: notifications.length,
            notifications
        });

    } catch (error) {
        console.error("Get Notifications Error:", error);

        return res.status(500).json({
            message: "Failed to fetch notifications"
        });
    }
};


// =====================================
// 2. MARK NOTIFICATION AS READ
// =====================================

exports.markNotificationAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        const notification = await Notification.findOneAndUpdate(
            {
                _id: notificationId,
                recipient: req.user.id
            },
            {
                $set: {
                    isRead: true
                }
            },
            {
                new: true
            }
        );

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            message: "Notification marked as read",
            notification
        });

    } catch (error) {
        console.error("Mark Notification Error:", error);

        return res.status(500).json({
            message: "Failed to update notification"
        });
    }
};


// =====================================
// 3. MARK ALL NOTIFICATIONS AS READ
// =====================================

exports.markAllNotificationsAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            {
                recipient: req.user.id,
                isRead: false
            },
            {
                $set: {
                    isRead: true
                }
            }
        );

        return res.status(200).json({
            message: "All notifications marked as read",
            updatedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark All Notifications Error:", error);

        return res.status(500).json({
            message: "Failed to update notifications"
        });
    }
};


// =====================================
// 4. DELETE A NOTIFICATION
// =====================================

exports.deleteNotification = async (req, res) => {
    try {
        const { notificationId } = req.params;

        const notification = await Notification.findOneAndDelete({
            _id: notificationId,
            recipient: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            message: "Notification deleted successfully"
        });

    } catch (error) {
        console.error("Delete Notification Error:", error);

        return res.status(500).json({
            message: "Failed to delete notification"
        });
    }
};