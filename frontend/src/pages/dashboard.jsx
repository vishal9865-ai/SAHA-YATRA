import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import "./dashboard.css";

function Dashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [rides, setRides] = useState([]);

    const [stats, setStats] = useState({
        totalRides: 0,
        passengersServed: 0,
        averageRating: 0,
        completedTrips: 0,
        moneySaved: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoading(true);
                setError("");

                // Fetch driver's published rides
                const ridesResponse = await API.get("/rides/my-rides");

                const myRides = ridesResponse.data.rides || [];

                setRides(myRides);

                const completedTrips = myRides.filter(
                    ride => ride.status === "completed"
                ).length;

                // Fetch passenger information for published rides
                const passengerResponses = await Promise.allSettled(
                    myRides.map(ride =>
                        API.get(`/bookings/ride-passengers/${ride._id}`)
                    )
                );

                let passengersServed = 0;

                passengerResponses.forEach(result => {
                    if (result.status === "fulfilled") {
                        const bookings =
                            result.value.data.bookings || [];

                        bookings.forEach(booking => {
                            if (
                                booking.status === "completed" ||
                                booking.status === "confirmed"
                            ) {
                                passengersServed +=
                                    Number(booking.seatsBooked) || 0;
                            }
                        });
                    }
                });

                // Fetch driver's average rating
                let averageRating = 0;

                const driverId = user?._id || user?.id;

                if (driverId) {
                    try {
                        const reviewResponse = await API.get(
                            `/reviews/driver/${driverId}`
                        );

                        averageRating =
                            reviewResponse.data.averageRating || 0;

                    } catch (reviewError) {
                        console.error(
                            "Unable to fetch driver rating:",
                            reviewError
                        );
                    }
                }

                // Fetch passenger's total money savings
                let moneySaved = 0;

                try {
                    const savingsResponse = await API.get(
                        "/bookings/my-savings"
                    );

                    moneySaved =
                        savingsResponse.data.totalSavings || 0;

                } catch (savingsError) {
                    console.error(
                        "Unable to fetch money savings:",
                        savingsError
                    );
                }

                setStats({
                    totalRides: myRides.length,
                    passengersServed,
                    averageRating,
                    completedTrips,
                    moneySaved
                });

            } catch (err) {
                console.error("Dashboard error:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load dashboard information."
                );

            } finally {
                setLoading(false);
            }
        };

        if (user) {
            fetchDashboardData();
        }

    }, [user]);

    const recentRides = [...rides]
        .sort(
            (a, b) =>
                new Date(b.createdAt || b.departureDate) -
                new Date(a.createdAt || a.departureDate)
        )
        .slice(0, 5);

    const getStatusClass = (status) => {
        if (status === "completed") return "completed";
        if (status === "cancelled") return "cancelled";
        if (status === "full") return "full";
        return "available";
    };

    return (
        <div className="dashboard-container">

            {/* Sidebar */}

            <aside className="sidebar">

                <h2 className="dashboard-logo">
                    SAHA <span>YATRA</span>
                </h2>

                <div className="sidebar-menu">

                    <button className="active">
                        🏠 Dashboard
                    </button>

                    <button onClick={() => navigate("/find-ride")}>
                        🔍 Find a Ride
                    </button>

                    <button onClick={() => navigate("/offer-ride")}>
                        🚗 Offer a Ride
                    </button>

                    <button onClick={() => navigate("/my-rides")}>
                        🚘 My Rides
                    </button>

                    <button onClick={() => navigate("/my-bookings")}>
                        📋 My Bookings
                    </button>

                    <button onClick={() => navigate("/profile")}>
                        👤 My Profile
                    </button>

                </div>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                >
                    🚪 Logout
                </button>

            </aside>

            {/* Main Dashboard */}

            <main className="dashboard-main">

                {/* Header */}

                <div className="dashboard-header">

                    <div>
                        <h1>
                            Welcome, {user?.fullName || "User"}! 👋
                        </h1>

                        <p>
                            Manage your campus journeys with SAHA YATRA.
                        </p>
                    </div>

                    <div className="profile-avatar">
                        {user?.fullName?.charAt(0).toUpperCase() || "U"}
                    </div>

                </div>

                {/* User Information */}

                <div className="user-info-card">

                    <div>
                        <h3>{user?.fullName}</h3>
                        <p>{user?.email}</p>
                    </div>

                    <span className="role-badge">
                        {user?.role}
                    </span>

                </div>

                {/* Statistics */}

                <section className="dashboard-stats">

                    <div className="stat-card">
                        <h3>
                            {loading ? "..." : stats.totalRides}
                        </h3>
                        <p>Total Rides Published</p>
                    </div>

                    <div className="stat-card">
                        <h3>
                            {loading ? "..." : stats.passengersServed}
                        </h3>
                        <p>Passengers Served</p>
                    </div>

                    <div className="stat-card">
                        <h3>
                            {loading
                                ? "..."
                                : `${stats.averageRating.toFixed(1)} ⭐`}
                        </h3>
                        <p>Average Driver Rating</p>
                    </div>

                    <div className="stat-card">
                        <h3>
                            {loading ? "..." : stats.completedTrips}
                        </h3>
                        <p>Completed Trips</p>
                    </div>

                    {/* Money Saved */}

                    <div className="stat-card">
                        <h3>
                            {loading
                                ? "..."
                                : `₹${stats.moneySaved.toLocaleString("en-IN")}`}
                        </h3>
                        <p>Money Saved 💰</p>
                    </div>

                </section>

                {/* Error Message */}

                {error && (
                    <div className="dashboard-error">
                        {error}
                    </div>
                )}

                {/* Recent Ride Activity */}

                <section className="recent-activity">

                    <div className="activity-header">
                        <h2>Recent Ride Activity</h2>

                        <button
                            onClick={() => navigate("/my-rides")}
                        >
                            View All →
                        </button>
                    </div>

                    {loading ? (

                        <div className="activity-empty">
                            Loading your rides...
                        </div>

                    ) : recentRides.length === 0 ? (

                        <div className="activity-empty">
                            <h3>No rides published yet 🚗</h3>

                            <p>
                                Start sharing your journey with other
                                campus members.
                            </p>

                            <button
                                onClick={() => navigate("/offer-ride")}
                            >
                                Publish Your First Ride
                            </button>
                        </div>

                    ) : (

                        <div className="activity-list">

                            {recentRides.map(ride => (

                                <div
                                    className="activity-item"
                                    key={ride._id}
                                >

                                    <div className="activity-route">
                                        <h3>
                                            {ride.pickup} → {ride.destination}
                                        </h3>

                                        <p>
                                            {new Date(
                                                ride.departureDate
                                            ).toLocaleDateString("en-IN", {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric"
                                            })}
                                        </p>
                                    </div>

                                    <span
                                        className={`activity-status ${getStatusClass(
                                            ride.status
                                        )}`}
                                    >
                                        {ride.status}
                                    </span>

                                </div>

                            ))}

                        </div>

                    )}

                </section>

                {/* Quick Actions */}

                <section className="quick-actions">

                    <h2>Quick Actions</h2>

                    <div className="action-grid">

                        <div className="action-card">
                            <div className="action-icon">🔍</div>

                            <h3>Find a Ride</h3>

                            <p>
                                Search for available rides matching
                                your destination.
                            </p>

                            <button onClick={() => navigate("/find-ride")}>
                                Search Rides →
                            </button>
                        </div>

                        <div className="action-card">
                            <div className="action-icon">🚗</div>

                            <h3>Offer a Ride</h3>

                            <p>
                                Publish your journey and connect
                                with other students.
                            </p>

                            <button onClick={() => navigate("/offer-ride")}>
                                Publish Ride →
                            </button>
                        </div>

                        <div className="action-card">
                            <div className="action-icon">🚘</div>

                            <h3>My Rides</h3>

                            <p>
                                View and manage all the rides
                                you have published.
                            </p>

                            <button onClick={() => navigate("/my-rides")}>
                                View My Rides →
                            </button>
                        </div>

                        <div className="action-card">
                            <div className="action-icon">📋</div>

                            <h3>My Bookings</h3>

                            <p>
                                Manage your ride requests
                                and booking history.
                            </p>

                            <button onClick={() => navigate("/my-bookings")}>
                                View Bookings →
                            </button>
                        </div>

                    </div>

                </section>

                {/* Information */}

                <section className="dashboard-info">

                    <h2>Travel Together, Save Together!</h2>

                    <p>
                        SAHA YATRA connects students and faculty
                        travelling in similar directions.
                        Share rides, reduce travel expenses
                        and make your campus journey easier.
                    </p>

                </section>

            </main>

        </div>
    );
}

export default Dashboard;