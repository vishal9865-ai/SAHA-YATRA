import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import "./navbar.css";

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
    // =========================================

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

    // =========================================
    // FETCH UNREAD CHAT COUNT
    // =========================================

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

    // =========================================
    // SOCKET.IO CONNECTION
    // =========================================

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
            console.error(
                "Notification socket error:",
                error.message
            );
        });

        const chatCountInterval = setInterval(() => {
            fetchChatUnreadCount();
        }, 10000);

        return () => {
            socket.disconnect();
            clearInterval(chatCountInterval);
        };
    }, [user, authToken]);

    // =========================================
    // CLOSE NOTIFICATIONS ON OUTSIDE CLICK
    // =========================================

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

    // =========================================
    // NAVIGATION HELPERS
    // =========================================

    const closeMobileMenu = () => {
        setShowMobileMenu(false);
    };

    const handleSectionNavigation = (sectionId) => {
        closeMobileMenu();

        const scrollToSection = () => {
            const section = document.getElementById(sectionId);

            if (section) {
                section.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        };

        if (window.location.pathname !== "/") {
            navigate("/");

            setTimeout(scrollToSection, 400);
        } else {
            scrollToSection();
        }
    };

    // =========================================
    // NOTIFICATION ACTIONS
    // =========================================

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
            console.error(
                "Failed to mark notification as read:",
                error
            );
        }
    };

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
            console.error(
                "Failed to mark all notifications as read:",
                error
            );
        }
    };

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
            console.error(
                "Failed to delete notification:",
                error
            );
        }
    };

    // =========================================
    // LOGOUT
    // =========================================

    const handleLogout = () => {
        closeMobileMenu();
        setShowNotifications(false);

        logout();
        navigate("/");
    };

    // =========================================
    // NOTIFICATION HELPERS
    // =========================================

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

    const formatNotificationDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // =========================================
    // RENDER
    // =========================================

    return (
        <header className="site-header">
            <nav className="navbar">

                {/* BRAND */}

                <Link
                    to="/"
                    className="navbar-brand"
                    onClick={closeMobileMenu}
                >
                    <span className="brand-mark">
                        S
                    </span>

                    <span className="brand-name">
                        SAHA<span>YATRA</span>
                    </span>
                </Link>

                {/* DESKTOP / MOBILE NAVIGATION */}

                <div
                    className={`navbar-navigation ${
                        showMobileMenu ? "mobile-open" : ""
                    }`}
                >
                    <ul className="nav-links">

                        <li>
                            <Link
                                to="/"
                                onClick={closeMobileMenu}
                            >
                                Home
                            </Link>
                        </li>

                        <li>
                            <Link
                                to="/about"
                                onClick={closeMobileMenu}
                            >
                                About
                            </Link>
                        </li>

                        <li>
                            <button
                                type="button"
                                onClick={() =>
                                    handleSectionNavigation("features")
                                }
                            >
                                Features
                            </button>
                        </li>

                        <li>
                            <button
                                type="button"
                                onClick={() =>
                                    handleSectionNavigation("how-it-works")
                                }
                            >
                                How It Works
                            </button>
                        </li>

                        {user && (
                            <>
                                <li className="nav-divider"></li>

                                <li>
                                    <Link
                                        to="/dashboard"
                                        onClick={closeMobileMenu}
                                    >
                                        Dashboard
                                    </Link>
                                </li>

                                <li>
                                    <Link
                                        to="/find-ride"
                                        onClick={closeMobileMenu}
                                    >
                                        Find Ride
                                    </Link>
                                </li>

                                <li>
                                    <Link
                                        to="/offer-ride"
                                        onClick={closeMobileMenu}
                                    >
                                        Offer Ride
                                    </Link>
                                </li>

                                {user.role === "admin" && (
                                    <li>
                                        <Link
                                            to="/admin"
                                            onClick={closeMobileMenu}
                                            className="admin-nav-link"
                                        >
                                            Admin
                                        </Link>
                                    </li>
                                )}

                                <li className="mobile-extra-link">
                                    <Link
                                        to="/my-bookings"
                                        onClick={closeMobileMenu}
                                    >
                                        My Bookings
                                    </Link>
                                </li>

                                <li className="mobile-extra-link">
                                    <Link
                                        to="/my-rides"
                                        onClick={closeMobileMenu}
                                    >
                                        My Rides
                                    </Link>
                                </li>

                                <li className="mobile-extra-link">
                                    <Link
                                        to="/emergency-contact"
                                        onClick={closeMobileMenu}
                                    >
                                        Emergency Contact
                                    </Link>
                                </li>
                            </>
                        )}
                    </ul>
                </div>

                {/* ACCOUNT ACTIONS */}

                <div className="navbar-actions">

                    {!user ? (
                        <div className="guest-actions">

                            <Link
                                to="/login"
                                className="nav-login-btn"
                            >
                                Login
                            </Link>

                            <Link
                                to="/register"
                                className="nav-register-btn"
                            >
                                Get Started
                                <span>→</span>
                            </Link>

                        </div>
                    ) : (
                        <div className="authenticated-actions">

                            {/* NOTIFICATIONS */}

                            <div
                                className="notification-wrapper"
                                ref={notificationRef}
                            >
                                <button
                                    type="button"
                                    className={`notification-bell ${
                                        showNotifications ? "active" : ""
                                    }`}
                                    onClick={() =>
                                        setShowNotifications(
                                            (previous) => !previous
                                        )
                                    }
                                    aria-label={`Notifications: ${unreadCount} unread. Chat messages: ${chatUnreadCount} unread.`}
                                    aria-expanded={showNotifications}
                                    title="Notifications"
                                >
                                    <span className="bell-icon">
                                        ♧
                                    </span>

                                    {unreadCount > 0 && (
                                        <span className="notification-badge">
                                            {unreadCount > 99
                                                ? "99+"
                                                : unreadCount}
                                        </span>
                                    )}

                                    {chatUnreadCount > 0 && (
                                        <span className="chat-unread-badge">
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
                                            <div>
                                                <h3>Notifications</h3>

                                                <p>
                                                    {unreadCount > 0
                                                        ? `${unreadCount} unread messages`
                                                        : "You're all caught up"}
                                                </p>
                                            </div>

                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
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
                                                                        type="button"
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
                                                                    type="button"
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

                            {/* USER PROFILE */}

                            <Link
                                to="/profile"
                                className="navbar-user"
                                onClick={closeMobileMenu}
                                title="View profile"
                            >
                                <span className="user-avatar">
                                    {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                                </span>

                                <span className="user-name">
                                    {user.fullName?.split(" ")[0] || "User"}
                                </span>
                            </Link>

                            {/* LOGOUT */}

                            <button
                                type="button"
                                onClick={handleLogout}
                                className="nav-logout-btn"
                            >
                                Logout
                            </button>

                        </div>
                    )}

                </div>

                {/* MOBILE MENU BUTTON */}

                <button
                    type="button"
                    className={`mobile-menu-toggle ${
                        showMobileMenu ? "active" : ""
                    }`}
                    onClick={() =>
                        setShowMobileMenu((previous) => !previous)
                    }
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

            </nav>
        </header>
    );
}

export default Navbar;