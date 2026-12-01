import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import "./Navbar.css";

function Navbar() {
    const { user, logout, token } = useAuth();
    const navigate = useNavigate();

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [chatUnreadCount, setChatUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [loadingNotifications, setLoadingNotifications] = useState(false);
    const [showMobileMenu, setShowMobileMenu] = useState(false);

    const notificationRef = useRef(null);

    const authToken = token || localStorage.getItem("token");

    // FETCH NOTIFICATIONS
    const fetchNotifications = async () => {
        if (!authToken) return;

        try {
            setLoadingNotifications(true);

            const response = await API.get("/notifications");

            setNotifications(response.data.notifications || []);
            setUnreadCount(response.data.unreadCount || 0);
        } catch (error) {
            console.error(
                "Failed to fetch notifications:",
                error.response?.data?.message || error.message
            );
        } finally {
            setLoadingNotifications(false);
        }
    };

    // FETCH UNREAD CHAT MESSAGE COUNT
    const fetchChatUnreadCount = async () => {
        if (!authToken) return;

        try {
            const response = await API.get("/chat/unread-counts");

            setChatUnreadCount(response.data.totalUnread || 0);
        } catch (error) {
            console.error(
                "Failed to fetch unread chat count:",
                error.response?.data?.message || error.message
            );
        }
    };

    // SOCKET.IO REAL-TIME NOTIFICATIONS AND CHAT COUNT
    useEffect(() => {
        if (!user || !authToken) {
            setNotifications([]);
            setUnreadCount(0);
            setChatUnreadCount(0);
            return;
        }

        fetchNotifications();
        fetchChatUnreadCount();

        const socket = io("http://localhost:5000", {
            auth: {
                token: authToken
            }
        });

        socket.on("new-notification", (notification) => {
            setNotifications((previous) => {
                const alreadyExists = previous.some(
                    (item) => item._id === notification._id
                );

                if (alreadyExists) return previous;

                return [notification, ...previous].slice(0, 50);
            });

            if (!notification.isRead) {
                setUnreadCount((previous) => previous + 1);
            }
        });

        socket.on("connect_error", (error) => {
            console.error("Notification socket error:", error.message);
        });

        // Refresh unread chat count every 10 seconds
        const chatCountInterval = setInterval(() => {
            fetchChatUnreadCount();
        }, 10000);

        return () => {
            socket.disconnect();
            clearInterval(chatCountInterval);
        };
    }, [user, authToken]);

    // CLOSE NOTIFICATION DROPDOWN WHEN CLICKING OUTSIDE
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setShowNotifications(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    // CLOSE MOBILE MENU AFTER CLICKING A LINK
    const handleMobileLinkClick = () => {
        setShowMobileMenu(false);
    };

    // MARK SINGLE NOTIFICATION AS READ
    const handleMarkAsRead = async (notificationId) => {
        try {
            await API.patch(`/notifications/read/${notificationId}`);

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification._id === notificationId
                        ? { ...notification, isRead: true }
                        : notification
                )
            );

            setUnreadCount((previous) => Math.max(0, previous - 1));
        } catch (error) {
            console.error("Failed to mark notification as read:", error);
        }
    };

    // MARK ALL NOTIFICATIONS AS READ
    const handleMarkAllAsRead = async () => {
        try {
            await API.patch("/notifications/read-all");

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    isRead: true
                }))
            );

            setUnreadCount(0);
        } catch (error) {
            console.error("Failed to mark all notifications as read:", error);
        }
    };

    // DELETE NOTIFICATION
    const handleDeleteNotification = async (notificationId) => {
        try {
            const notification = notifications.find(
                (item) => item._id === notificationId
            );

            await API.delete(`/notifications/${notificationId}`);

            setNotifications((previous) =>
                previous.filter((item) => item._id !== notificationId)
            );

            if (notification && !notification.isRead) {
                setUnreadCount((previous) => Math.max(0, previous - 1));
            }
        } catch (error) {
            console.error("Failed to delete notification:", error);
        }
    };

    // LOGOUT
    const handleLogout = () => {
        setShowMobileMenu(false);
        logout();
        navigate("/");
    };

    // NOTIFICATION ICON
    const getNotificationIcon = (type) => {
        switch (type) {
            case "booking":
                return "🎫";
            case "booking_cancelled":
                return "❌";
            case "ride_cancelled":
                return "🚫";
            case "ride_started":
                return "🚗";
            case "ride_completed":
                return "✅";
            default:
                return "🔔";
        }
    };

    // FORMAT DATE
    const formatNotificationDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <nav className="navbar">

            {/* LOGO */}
            <Link
                to="/"
                className="logo"
                onClick={handleMobileLinkClick}
            >
                <span>SAHA</span> YATRA
            </Link>

            {/* MOBILE HAMBURGER BUTTON */}
            <button
                type="button"
                className={`mobile-menu-toggle ${
                    showMobileMenu ? "active" : ""
                }`}
                onClick={() => setShowMobileMenu((previous) => !previous)}
                aria-label={
                    showMobileMenu
                        ? "Close navigation menu"
                        : "Open navigation menu"
                }
                aria-expanded={showMobileMenu}
                aria-controls="main-navigation"
            >
                <span></span>
                <span></span>
                <span></span>
            </button>

            {/* NAVIGATION LINKS */}
            <ul
                id="main-navigation"
                className={`nav-links ${
                    showMobileMenu ? "mobile-open" : ""
                }`}
            >
                <li>
                    <Link to="/" onClick={handleMobileLinkClick}>
                        Home
                    </Link>
                </li>

                <li>
                    <Link to="/#about" onClick={handleMobileLinkClick}>
                        About
                    </Link>
                </li>

                <li>
                    <Link to="/#features" onClick={handleMobileLinkClick}>
                        Features
                    </Link>
                </li>

                <li>
                    <Link to="/#how-it-works" onClick={handleMobileLinkClick}>
                        How It Works
                    </Link>
                </li>

                {user && (
                    <>
                        <li>
                            <Link
                                to="/dashboard"
                                onClick={handleMobileLinkClick}
                            >
                                Dashboard
                            </Link>
                        </li>

                        {/* ADMIN DASHBOARD LINK */}
                        {user.role === "admin" && (
                            <li>
                                <Link
                                    to="/admin"
                                    onClick={handleMobileLinkClick}
                                >
                                    Admin Dashboard
                                </Link>
                            </li>
                        )}

                        <li>
                            <Link
                                to="/emergency-contact"
                                onClick={handleMobileLinkClick}
                            >
                                Emergency Contact
                            </Link>
                        </li>
                    </>
                )}
            </ul>

            {/* AUTHENTICATION BUTTONS */}
            <div className="nav-buttons">
                {!user ? (
                    <>
                        <Link to="/login" className="login-btn">
                            Login
                        </Link>

                        <Link to="/register" className="register-btn">
                            Get Started
                        </Link>
                    </>
                ) : (
                    <>
                        {/* NOTIFICATION BELL */}
                        <div
                            className="notification-wrapper"
                            ref={notificationRef}
                        >
                            <button
                                className="notification-bell"
                                onClick={() => {
                                    setShowNotifications(
                                        (previous) => !previous
                                    );
                                }}
                                aria-label={`Notifications: ${unreadCount} unread, Chat messages: ${chatUnreadCount} unread`}
                                aria-expanded={showNotifications}
                                title={`${unreadCount} unread notifications, ${chatUnreadCount} unread messages`}
                                style={{ position: "relative" }}
                            >
                                <span className="bell-icon">🔔</span>

                                {/* NOTIFICATION BADGE */}
                                {unreadCount > 0 && (
                                    <span className="notification-badge">
                                        {unreadCount > 99
                                            ? "99+"
                                            : unreadCount}
                                    </span>
                                )}

                                {/* CHAT UNREAD MESSAGE BADGE */}
                                {chatUnreadCount > 0 && (
                                    <span
                                        style={{
                                            position: "absolute",
                                            bottom: "-7px",
                                            right: "-9px",
                                            minWidth: "19px",
                                            height: "19px",
                                            padding: "0 4px",
                                            borderRadius: "12px",
                                            background: "#16a34a",
                                            color: "#ffffff",
                                            fontSize: "10px",
                                            fontWeight: "bold",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            border: "2px solid white",
                                            zIndex: 2
                                        }}
                                    >
                                        {chatUnreadCount > 99
                                            ? "99+"
                                            : chatUnreadCount}
                                    </span>
                                )}
                            </button>

                            {/* NOTIFICATION DROPDOWN */}
                            {showNotifications && (
                                <div className="notification-dropdown">
                                    <div className="notification-header">
                                        <h3>Notifications</h3>

                                        {unreadCount > 0 && (
                                            <button
                                                className="mark-all-btn"
                                                onClick={handleMarkAllAsRead}
                                            >
                                                Mark all read
                                            </button>
                                        )}
                                    </div>

                                    <div className="notification-list">
                                        {loadingNotifications ? (
                                            <div className="notification-empty">
                                                Loading notifications...
                                            </div>
                                        ) : notifications.length === 0 ? (
                                            <div className="notification-empty">
                                                <span>🔔</span>
                                                <p>No notifications yet</p>
                                            </div>
                                        ) : (
                                            notifications.map((notification) => (
                                                <div
                                                    key={notification._id}
                                                    className={`notification-item ${
                                                        !notification.isRead
                                                            ? "unread"
                                                            : ""
                                                    }`}
                                                >
                                                    <div className="notification-icon">
                                                        {getNotificationIcon(
                                                            notification.type
                                                        )}
                                                    </div>

                                                    <div className="notification-content">
                                                        <h4>
                                                            {notification.title}
                                                        </h4>

                                                        <p>
                                                            {notification.message}
                                                        </p>

                                                        <span className="notification-date">
                                                            {formatNotificationDate(
                                                                notification.createdAt
                                                            )}
                                                        </span>

                                                        <div className="notification-actions">
                                                            {!notification.isRead && (
                                                                <button
                                                                    onClick={() =>
                                                                        handleMarkAsRead(
                                                                            notification._id
                                                                        )
                                                                    }
                                                                >
                                                                    Mark as read
                                                                </button>
                                                            )}

                                                            <button
                                                                className="delete-notification-btn"
                                                                onClick={() =>
                                                                    handleDeleteNotification(
                                                                        notification._id
                                                                    )
                                                                }
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {!notification.isRead && (
                                                        <span className="unread-dot"></span>
                                                    )}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <span className="nav-user">
                            Welcome, {user.fullName?.split(" ")[0] || "User"}
                        </span>

                        <button
                            onClick={handleLogout}
                            className="login-btn"
                        >
                            Logout
                        </button>
                    </>
                )}
            </div>
        </nav>
    );
}

export default Navbar;