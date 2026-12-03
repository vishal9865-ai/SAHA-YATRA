import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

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

                const ridesResponse = await API.get("/rides/my-rides");
                const myRides = ridesResponse.data.rides || [];

                setRides(myRides);

                const completedTrips = myRides.filter(
                    ride => ride.status === "completed"
                ).length;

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
        );

    const getStatusClass = (status) => {
        if (status === "completed") return "completed";
        if (status === "cancelled") return "cancelled";
        if (status === "full") return "full";
        return "available";
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    const firstName =
        user?.fullName?.trim().split(" ")[0] || "User";

    return (
        <main className="premium-dashboard">

            <style>{`

                .premium-dashboard {
                    min-height: calc(100vh - 78px);
                    padding: 38px 5% 45px;
                    background: #0b1120;
                    color: #f1f5f9;
                    font-family: inherit;
                }

                .dashboard-content {
                    width: 100%;
                    max-width: 1450px;
                    margin: 0 auto;
                }

                /* HEADER */

                .dashboard-topbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 20px;
                    margin-bottom: 28px;
                }

                .dashboard-eyebrow {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    margin-bottom: 11px;
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 2px;
                }

                .dashboard-eyebrow::before {
                    content: "";
                    width: 22px;
                    height: 2px;
                    background: #18c58f;
                }

                .dashboard-heading h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(27px, 3vw, 36px);
                    font-weight: 800;
                    letter-spacing: -1.2px;
                }

                .dashboard-heading h1 span {
                    color: #18c58f;
                }

                .dashboard-heading p {
                    margin: 9px 0 0;
                    color: #8998ad;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .dashboard-header-actions {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .dashboard-profile {
                    width: 42px;
                    height: 42px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 1px solid rgba(24, 197, 143, 0.4);
                    border-radius: 50%;
                    background: rgba(24, 197, 143, 0.12);
                    color: #18c58f;
                    font-size: 16px;
                    font-weight: 800;
                }

                .dashboard-logout {
                    height: 40px;
                    padding: 0 16px;
                    border: 1px solid #34445d;
                    border-radius: 7px;
                    background: transparent;
                    color: #aebbd0;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .dashboard-logout:hover {
                    border-color: #f87171;
                    color: #f87171;
                }

                /* USER INFORMATION */

                .dashboard-user-strip {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    padding: 17px 21px;
                    margin-bottom: 27px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #111a2d;
                }

                .dashboard-user-details {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    min-width: 0;
                }

                .dashboard-user-avatar {
                    width: 43px;
                    height: 43px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border-radius: 8px;
                    background: #1c2a42;
                    color: #18c58f;
                    font-size: 17px;
                    font-weight: 800;
                }

                .dashboard-user-details h3 {
                    margin: 0 0 5px;
                    color: #e8eef7;
                    font-size: 13px;
                    font-weight: 750;
                }

                .dashboard-user-details p {
                    margin: 0;
                    color: #8392a8;
                    font-size: 11px;
                    word-break: break-word;
                }

                .dashboard-role {
                    padding: 7px 12px;
                    border: 1px solid rgba(24, 197, 143, 0.25);
                    border-radius: 5px;
                    background: rgba(24, 197, 143, 0.08);
                    color: #18c58f;
                    font-size: 9px;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }

                /* SECTION HEADINGS */

                .dashboard-section-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    margin-bottom: 16px;
                }

                .dashboard-section-heading h2 {
                    margin: 0;
                    color: #e9eff8;
                    font-size: 16px;
                    font-weight: 750;
                }

                .dashboard-section-heading p {
                    margin: 5px 0 0;
                    color: #8190a5;
                    font-size: 10px;
                }

                /* STATISTICS */

                .dashboard-stats-section {
                    margin-bottom: 29px;
                }

                .dashboard-stats-grid {
                    display: grid;
                    grid-template-columns: repeat(5, minmax(0, 1fr));
                    gap: 13px;
                }

                .dashboard-stat-card {
                    min-width: 0;
                    padding: 18px 16px;
                    border: 1px solid #29374d;
                    border-radius: 8px;
                    background: #111a2d;
                    transition: 0.2s ease;
                }

                .dashboard-stat-card:hover {
                    border-color: #3b536b;
                    transform: translateY(-2px);
                }

                .dashboard-stat-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 7px;
                    margin-bottom: 18px;
                }

                .dashboard-stat-label {
                    color: #93a1b5;
                    font-size: 10px;
                    font-weight: 650;
                    line-height: 1.5;
                }

                .dashboard-stat-mark {
                    width: 25px;
                    height: 25px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border: 1px solid rgba(24, 197, 143, 0.25);
                    border-radius: 5px;
                    background: rgba(24, 197, 143, 0.08);
                    color: #18c58f;
                    font-size: 12px;
                    font-weight: 800;
                }

                .dashboard-stat-value {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(22px, 2.3vw, 29px);
                    font-weight: 800;
                    letter-spacing: -1px;
                    overflow-wrap: anywhere;
                }

                .dashboard-stat-caption {
                    margin: 7px 0 0;
                    color: #718198;
                    font-size: 9px;
                }

                /* ERROR */

                .dashboard-error {
                    padding: 13px 16px;
                    margin-bottom: 20px;
                    border: 1px solid rgba(248, 113, 113, 0.3);
                    border-radius: 7px;
                    background: rgba(248, 113, 113, 0.08);
                    color: #fca5a5;
                    font-size: 12px;
                }

                /* MAIN TWO-COLUMN LAYOUT */

                .dashboard-main-grid {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr) minmax(0, 1.55fr);
                    gap: 18px;
                    align-items: stretch;
                }

                .dashboard-panel {
                    min-width: 0;
                    height: 410px;
                    padding: 22px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #111a2d;
                    display: flex;
                    flex-direction: column;
                }

                .dashboard-panel .dashboard-section-heading {
                    flex-shrink: 0;
                    margin-bottom: 17px;
                }

                .dashboard-view-all {
                    padding: 6px 0;
                    border: none;
                    background: transparent;
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 750;
                    cursor: pointer;
                }

                .dashboard-view-all:hover {
                    color: #6be3bd;
                }

                /* SCROLLABLE RIDE ACTIVITY */

                .dashboard-activity-scroll {
                    min-height: 0;
                    flex: 1;
                    overflow-y: auto;
                    overflow-x: hidden;
                    padding-right: 7px;
                    scrollbar-width: thin;
                    scrollbar-color: #34445d transparent;
                }

                .dashboard-activity-scroll::-webkit-scrollbar {
                    width: 5px;
                }

                .dashboard-activity-scroll::-webkit-scrollbar-track {
                    background: transparent;
                }

                .dashboard-activity-scroll::-webkit-scrollbar-thumb {
                    border-radius: 10px;
                    background: #34445d;
                }

                .dashboard-activity-scroll::-webkit-scrollbar-thumb:hover {
                    background: #18c58f;
                }

                .dashboard-activity-list {
                    display: flex;
                    flex-direction: column;
                }

                .dashboard-activity-item {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 17px 3px;
                    border-bottom: 1px solid #26354a;
                }

                .dashboard-activity-item:last-child {
                    border-bottom: none;
                }

                .dashboard-activity-route {
                    min-width: 0;
                }

                .dashboard-activity-route h3 {
                    margin: 0;
                    color: #e2eaf4;
                    font-size: 12px;
                    font-weight: 700;
                    line-height: 1.6;
                    overflow-wrap: anywhere;
                }

                .dashboard-activity-route p {
                    margin: 6px 0 0;
                    color: #8190a5;
                    font-size: 10px;
                }

                .dashboard-activity-status {
                    flex-shrink: 0;
                    padding: 6px 9px;
                    border-radius: 5px;
                    font-size: 9px;
                    font-weight: 800;
                    text-transform: capitalize;
                }

                .dashboard-activity-status.available {
                    background: rgba(24, 197, 143, 0.1);
                    color: #37d9a7;
                }

                .dashboard-activity-status.completed {
                    background: rgba(96, 165, 250, 0.1);
                    color: #93c5fd;
                }

                .dashboard-activity-status.cancelled {
                    background: rgba(248, 113, 113, 0.1);
                    color: #fca5a5;
                }

                .dashboard-activity-status.full {
                    background: rgba(251, 191, 36, 0.1);
                    color: #fcd34d;
                }

                /* EMPTY STATE */

                .dashboard-empty {
                    min-height: 220px;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 25px 15px;
                    text-align: center;
                }

                .dashboard-empty-line {
                    width: 35px;
                    height: 3px;
                    margin-bottom: 16px;
                    border-radius: 3px;
                    background: #18c58f;
                }

                .dashboard-empty h3 {
                    margin: 0 0 9px;
                    color: #e6edf7;
                    font-size: 14px;
                }

                .dashboard-empty p {
                    max-width: 310px;
                    margin: 0 auto 17px;
                    color: #8998ad;
                    font-size: 11px;
                    line-height: 1.7;
                }

                .dashboard-primary-btn {
                    min-height: 39px;
                    padding: 0 16px;
                    border: 1px solid #18c58f;
                    border-radius: 6px;
                    background: #18c58f;
                    color: #061710;
                    font-size: 10px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .dashboard-primary-btn:hover {
                    background: #12a979;
                    border-color: #12a979;
                }

                /* QUICK ACTIONS */

                .dashboard-actions-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    grid-template-rows: repeat(2, minmax(0, 1fr));
                    gap: 12px;
                    flex: 1;
                    min-height: 0;
                }

                .dashboard-action-item {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 12px;
                    min-width: 0;
                    padding: 16px;
                    border: 1px solid #29374d;
                    border-radius: 7px;
                    background: #0e192b;
                    text-align: left;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .dashboard-action-item:hover {
                    border-color: #18c58f;
                    background: rgba(24, 197, 143, 0.05);
                    transform: translateY(-2px);
                }

                .dashboard-action-copy {
                    min-width: 0;
                }

                .dashboard-action-copy h3 {
                    margin: 0 0 7px;
                    color: #e6edf7;
                    font-size: 12px;
                    font-weight: 750;
                }

                .dashboard-action-copy p {
                    margin: 0;
                    color: #8392a8;
                    font-size: 10px;
                    line-height: 1.6;
                }

                .dashboard-action-bottom {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    width: 100%;
                }

                .dashboard-action-label {
                    color: #718198;
                    font-size: 9px;
                }

                .dashboard-action-arrow {
                    color: #18c58f;
                    font-size: 17px;
                }

                /* INFORMATION PANEL */

                .dashboard-info-panel {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 25px;
                    padding: 21px 25px;
                    margin-top: 19px;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 9px;
                    background: rgba(24, 197, 143, 0.045);
                }

                .dashboard-info-copy h2 {
                    margin: 0 0 7px;
                    color: #e9f3f0;
                    font-size: 15px;
                    font-weight: 750;
                }

                .dashboard-info-copy p {
                    max-width: 700px;
                    margin: 0;
                    color: #92a397;
                    font-size: 10px;
                    line-height: 1.8;
                }

                .dashboard-info-label {
                    flex-shrink: 0;
                    color: #18c58f;
                    font-size: 9px;
                    font-weight: 800;
                    letter-spacing: 1.3px;
                }

                /* RESPONSIVE */

                @media (max-width: 1050px) {
                    .dashboard-stats-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }

                    .dashboard-main-grid {
                        grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
                    }

                    .dashboard-panel {
                        height: 430px;
                        padding: 18px;
                    }

                    .dashboard-actions-grid {
                        gap: 9px;
                    }

                    .dashboard-action-item {
                        padding: 12px;
                    }
                }

                @media (max-width: 760px) {
                    .dashboard-main-grid {
                        grid-template-columns: 1fr;
                    }

                    .dashboard-panel {
                        height: 390px;
                    }

                    .dashboard-actions-grid {
                        grid-template-rows: repeat(2, minmax(125px, 1fr));
                    }

                    .dashboard-action-item {
                        padding: 16px;
                    }
                }

                @media (max-width: 600px) {
                    .premium-dashboard {
                        padding: 28px 16px 38px;
                    }

                    .dashboard-topbar {
                        align-items: flex-start;
                    }

                    .dashboard-heading h1 {
                        font-size: 26px;
                    }

                    .dashboard-heading p {
                        font-size: 11px;
                    }

                    .dashboard-header-actions {
                        gap: 7px;
                    }

                    .dashboard-profile {
                        width: 35px;
                        height: 35px;
                        font-size: 13px;
                    }

                    .dashboard-logout {
                        height: 35px;
                        padding: 0 10px;
                        font-size: 10px;
                    }

                    .dashboard-user-strip {
                        padding: 14px;
                    }

                    .dashboard-user-avatar {
                        width: 39px;
                        height: 39px;
                    }

                    .dashboard-user-details p {
                        font-size: 10px;
                    }

                    .dashboard-stats-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 10px;
                    }

                    .dashboard-stat-card {
                        padding: 15px 12px;
                    }

                    .dashboard-stat-top {
                        margin-bottom: 13px;
                    }

                    .dashboard-stat-label {
                        font-size: 9px;
                    }

                    .dashboard-stat-value {
                        font-size: 23px;
                    }

                    .dashboard-panel {
                        padding: 17px 14px;
                    }

                    .dashboard-info-panel {
                        align-items: flex-start;
                        flex-direction: column;
                        padding: 19px;
                    }

                    .dashboard-info-label {
                        margin-top: 3px;
                    }
                }

                @media (max-width: 390px) {
                    .dashboard-topbar {
                        flex-wrap: wrap;
                    }

                    .dashboard-header-actions {
                        width: 100%;
                        justify-content: flex-end;
                    }

                    .dashboard-stat-value {
                        font-size: 20px;
                    }

                    .dashboard-actions-grid {
                        grid-template-columns: 1fr;
                        grid-template-rows: auto;
                    }

                    .dashboard-action-item {
                        min-height: 115px;
                    }

                    .dashboard-panel {
                        height: auto;
                        min-height: 390px;
                    }

                    .dashboard-activity-scroll {
                        max-height: 300px;
                    }

                    .dashboard-activity-item {
                        align-items: flex-start;
                        flex-direction: column;
                    }
                }

            `}</style>

            <div className="dashboard-content">

                {/* HEADER */}

                <header className="dashboard-topbar">

                    <div className="dashboard-heading">

                        <div className="dashboard-eyebrow">
                            YOUR SAHA YATRA SPACE
                        </div>

                        <h1>
                            Welcome back, <span>{firstName}.</span>
                        </h1>

                        <p>
                            Here's an overview of your journeys and activity.
                        </p>

                    </div>

                    <div className="dashboard-header-actions">

                        <div className="dashboard-profile">
                            {user?.fullName?.charAt(0).toUpperCase() || "U"}
                        </div>

                        <button
                            className="dashboard-logout"
                            onClick={handleLogout}
                        >
                            Log out
                        </button>

                    </div>

                </header>

                {/* USER INFORMATION */}

                <section className="dashboard-user-strip">

                    <div className="dashboard-user-details">

                        <div className="dashboard-user-avatar">
                            {user?.fullName?.charAt(0).toUpperCase() || "U"}
                        </div>

                        <div>
                            <h3>{user?.fullName || "User"}</h3>
                            <p>{user?.email || ""}</p>
                        </div>

                    </div>

                    <span className="dashboard-role">
                        {user?.role || "Member"}
                    </span>

                </section>

                {/* STATISTICS */}

                <section className="dashboard-stats-section">

                    <div className="dashboard-section-heading">
                        <div>
                            <h2>Your Overview</h2>
                            <p>A snapshot of your SAHA YATRA activity.</p>
                        </div>
                    </div>

                    <div className="dashboard-stats-grid">

                        <div className="dashboard-stat-card">
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-label">
                                    Total Rides Published
                                </span>
                                <span className="dashboard-stat-mark">R</span>
                            </div>
                            <h3 className="dashboard-stat-value">
                                {loading ? "..." : stats.totalRides}
                            </h3>
                            <p className="dashboard-stat-caption">
                                Rides shared by you
                            </p>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-label">
                                    Passengers Served
                                </span>
                                <span className="dashboard-stat-mark">P</span>
                            </div>
                            <h3 className="dashboard-stat-value">
                                {loading ? "..." : stats.passengersServed}
                            </h3>
                            <p className="dashboard-stat-caption">
                                Confirmed and completed seats
                            </p>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-label">
                                    Average Driver Rating
                                </span>
                                <span className="dashboard-stat-mark">★</span>
                            </div>
                            <h3 className="dashboard-stat-value">
                                {loading
                                    ? "..."
                                    : `${Number(stats.averageRating).toFixed(1)}/5`}
                            </h3>
                            <p className="dashboard-stat-caption">
                                Your average review score
                            </p>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-label">
                                    Completed Trips
                                </span>
                                <span className="dashboard-stat-mark">✓</span>
                            </div>
                            <h3 className="dashboard-stat-value">
                                {loading ? "..." : stats.completedTrips}
                            </h3>
                            <p className="dashboard-stat-caption">
                                Successfully completed rides
                            </p>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-label">
                                    Money Saved
                                </span>
                                <span className="dashboard-stat-mark">₹</span>
                            </div>
                            <h3 className="dashboard-stat-value">
                                {loading
                                    ? "..."
                                    : `₹${Number(stats.moneySaved).toLocaleString("en-IN")}`}
                            </h3>
                            <p className="dashboard-stat-caption">
                                Your total travel savings
                            </p>
                        </div>

                    </div>

                </section>

                {error && (
                    <div className="dashboard-error">
                        {error}
                    </div>
                )}

                {/* QUICK ACTIONS - NOW ON THE LEFT */}

                <div className="dashboard-main-grid">

                    <section className="dashboard-panel">

                        <div className="dashboard-section-heading">
                            <div>
                                <h2>Quick Actions</h2>
                                <p>Get where you need to go.</p>
                            </div>
                        </div>

                        <div className="dashboard-actions-grid">

                            <button
                                className="dashboard-action-item"
                                onClick={() => navigate("/find-ride")}
                            >
                                <div className="dashboard-action-copy">
                                    <h3>Find a Ride</h3>
                                    <p>
                                        Explore available journeys
                                        and find a suitable ride.
                                    </p>
                                </div>

                                <div className="dashboard-action-bottom">
                                    <span className="dashboard-action-label">
                                        Explore rides
                                    </span>
                                    <span className="dashboard-action-arrow">→</span>
                                </div>
                            </button>

                            <button
                                className="dashboard-action-item"
                                onClick={() => navigate("/offer-ride")}
                            >
                                <div className="dashboard-action-copy">
                                    <h3>Offer a Ride</h3>
                                    <p>
                                        Share your upcoming journey
                                        with campus members.
                                    </p>
                                </div>

                                <div className="dashboard-action-bottom">
                                    <span className="dashboard-action-label">
                                        Publish journey
                                    </span>
                                    <span className="dashboard-action-arrow">→</span>
                                </div>
                            </button>

                            <button
                                className="dashboard-action-item"
                                onClick={() => navigate("/my-rides")}
                            >
                                <div className="dashboard-action-copy">
                                    <h3>My Rides</h3>
                                    <p>
                                        View and manage your
                                        published rides.
                                    </p>
                                </div>

                                <div className="dashboard-action-bottom">
                                    <span className="dashboard-action-label">
                                        Manage rides
                                    </span>
                                    <span className="dashboard-action-arrow">→</span>
                                </div>
                            </button>

                            <button
                                className="dashboard-action-item"
                                onClick={() => navigate("/my-bookings")}
                            >
                                <div className="dashboard-action-copy">
                                    <h3>My Bookings</h3>
                                    <p>
                                        Check your bookings
                                        and travel history.
                                    </p>
                                </div>

                                <div className="dashboard-action-bottom">
                                    <span className="dashboard-action-label">
                                        View bookings
                                    </span>
                                    <span className="dashboard-action-arrow">→</span>
                                </div>
                            </button>

                        </div>

                    </section>

                    {/* RECENT RIDE ACTIVITY - NOW ON THE RIGHT */}

                    <section className="dashboard-panel">

                        <div className="dashboard-section-heading">

                            <div>
                                <h2>Recent Ride Activity</h2>
                                <p>Your latest published journeys.</p>
                            </div>

                            <button
                                className="dashboard-view-all"
                                onClick={() => navigate("/my-rides")}
                            >
                                View all →
                            </button>

                        </div>

                        <div className="dashboard-activity-scroll">

                            {loading ? (

                                <div className="dashboard-empty">
                                    <p>Loading your ride activity...</p>
                                </div>

                            ) : recentRides.length === 0 ? (

                                <div className="dashboard-empty">

                                    <div className="dashboard-empty-line"></div>

                                    <h3>No rides published yet</h3>

                                    <p>
                                        Start sharing your journey with other
                                        campus members and make your commute
                                        more convenient.
                                    </p>

                                    <button
                                        className="dashboard-primary-btn"
                                        onClick={() => navigate("/offer-ride")}
                                    >
                                        Publish your first ride
                                    </button>

                                </div>

                            ) : (

                                <div className="dashboard-activity-list">

                                    {recentRides.map(ride => (

                                        <div
                                            className="dashboard-activity-item"
                                            key={ride._id}
                                        >

                                            <div className="dashboard-activity-route">

                                                <h3>
                                                    {ride.pickup} → {ride.destination}
                                                </h3>

                                                <p>
                                                    Departure: {formatDate(ride.departureDate)}
                                                </p>

                                            </div>

                                            <span
                                                className={`dashboard-activity-status ${getStatusClass(
                                                    ride.status
                                                )}`}
                                            >
                                                {ride.status}
                                            </span>

                                        </div>

                                    ))}

                                </div>

                            )}

                        </div>

                    </section>

                </div>

                {/* INFORMATION PANEL */}

                <section className="dashboard-info-panel">

                    <div className="dashboard-info-copy">
                        <h2>Travel Together. Save Together.</h2>

                        <p>
                            SAHA YATRA connects students and faculty
                            travelling in similar directions. Share rides,
                            reduce travel expenses and make your campus
                            journey easier.
                        </p>
                    </div>

                    <div className="dashboard-info-label">
                        BETTER JOURNEYS, TOGETHER
                    </div>

                </section>

            </div>

        </main>
    );
}

export default Dashboard;