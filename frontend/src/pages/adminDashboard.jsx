import { useEffect, useState } from "react";

function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                setError("");

                const token = localStorage.getItem("token");

                const response = await fetch(
                    "http://localhost:5000/api/admin/stats",
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json"
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Unable to load dashboard statistics"
                    );
                }

                setStats(data.stats);

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const cards = stats
        ? [
            {
                title: "Total Users",
                value: stats.users.total,
                detail: `${stats.users.students} Students · ${stats.users.faculty} Faculty`,
                icon: "US",
                category: "USERS"
            },
            {
                title: "Total Rides",
                value: stats.rides.total,
                detail: `${stats.rides.available} Available rides`,
                icon: "RD",
                category: "RIDES"
            },
            {
                title: "Active Rides",
                value: stats.rides.active,
                detail: "Currently live rides",
                icon: "AC",
                category: "LIVE ACTIVITY"
            },
            {
                title: "Total Bookings",
                value: stats.bookings.total,
                detail: `${stats.bookings.confirmed} Confirmed bookings`,
                icon: "BK",
                category: "BOOKINGS"
            },
            {
                title: "Completed Bookings",
                value: stats.bookings.completed,
                detail: "Successfully completed",
                icon: "CP",
                category: "COMPLETION"
            },
            {
                title: "Pending Payments",
                value: stats.payments.pending,
                detail: "Awaiting payment",
                icon: "PY",
                category: "PAYMENTS"
            },
            {
                title: "Total Revenue",
                value: `₹${Number(
                    stats.payments.totalRevenue
                ).toLocaleString("en-IN")}`,
                detail: "Successful payments",
                icon: "₹",
                category: "REVENUE",
                highlight: true
            }
        ]
        : [];

    if (loading) {
        return (
            <div style={styles.messagePage}>
                <div style={styles.loader}></div>

                <h3 style={styles.loadingTitle}>
                    Loading Admin Dashboard
                </h3>

                <p style={styles.loadingText}>
                    Fetching your platform statistics...
                </p>

                <style>{`
                    @keyframes adminSpin {
                        to {
                            transform: rotate(360deg);
                        }
                    }
                `}</style>
            </div>
        );
    }

    if (error) {
        return (
            <div style={styles.messagePage}>
                <div style={styles.errorIcon}>!</div>

                <h3 style={styles.errorTitle}>
                    Unable to load dashboard
                </h3>

                <p style={styles.errorText}>
                    {error}
                </p>

                <button
                    style={styles.button}
                    onClick={() => window.location.reload()}
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div style={styles.page}>
            <div style={styles.container}>

                {/* DASHBOARD HEADER */}

                <header style={styles.header}>
                    <div>
                        <div style={styles.eyebrow}>
                            SAHA YATRA / ADMINISTRATION
                        </div>

                        <h1 style={styles.heading}>
                            Admin Dashboard
                        </h1>

                        <p style={styles.subtitle}>
                            Monitor platform activity, users, rides,
                            bookings and payments.
                        </p>
                    </div>

                    <div style={styles.adminBadge}>
                        <span style={styles.adminDot}></span>
                        ADMIN ACCESS
                    </div>
                </header>

                {/* OVERVIEW SECTION */}

                <section style={styles.section}>
                    <div style={styles.sectionHeader}>
                        <div>
                            <h2 style={styles.sectionHeading}>
                                Platform Overview
                            </h2>

                            <p style={styles.sectionSubtitle}>
                                A snapshot of your SAHA YATRA platform.
                            </p>
                        </div>

                        <div style={styles.liveBadge}>
                            <span style={styles.liveDot}></span>
                            Dashboard Active
                        </div>
                    </div>

                    {/* STATISTICS GRID */}

                    <div style={styles.grid}>
                        {cards.map((card, index) => (
                            <div
                                key={index}
                                style={{
                                    ...styles.card,
                                    ...(card.highlight
                                        ? styles.revenueCard
                                        : {})
                                }}
                            >
                                <div style={styles.cardTop}>
                                    <span style={styles.cardCategory}>
                                        {card.category}
                                    </span>

                                    <div
                                        style={{
                                            ...styles.cardIcon,
                                            ...(card.highlight
                                                ? styles.revenueIcon
                                                : {})
                                        }}
                                    >
                                        {card.icon}
                                    </div>
                                </div>

                                <h3 style={styles.cardTitle}>
                                    {card.title}
                                </h3>

                                <p
                                    style={{
                                        ...styles.cardValue,
                                        ...(card.highlight
                                            ? styles.revenueValue
                                            : {})
                                    }}
                                >
                                    {card.value}
                                </p>

                                <div style={styles.cardDivider}></div>

                                <p style={styles.cardDetail}>
                                    {card.detail}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* PLATFORM SUMMARY */}

                <section style={styles.summarySection}>
                    <div style={styles.summaryHeader}>
                        <div>
                            <h2 style={styles.sectionHeading}>
                                Platform Summary
                            </h2>

                            <p style={styles.sectionSubtitle}>
                                Key operational figures at a glance.
                            </p>
                        </div>
                    </div>

                    <div style={styles.summaryGrid}>
                        <div style={styles.summaryItem}>
                            <span style={styles.summaryLabel}>
                                Registered Users
                            </span>

                            <strong style={styles.summaryValue}>
                                {stats.users.total}
                            </strong>

                            <span style={styles.summaryHint}>
                                Students and faculty
                            </span>
                        </div>

                        <div style={styles.summaryItem}>
                            <span style={styles.summaryLabel}>
                                Available Rides
                            </span>

                            <strong style={styles.summaryValue}>
                                {stats.rides.available}
                            </strong>

                            <span style={styles.summaryHint}>
                                Open for booking
                            </span>
                        </div>

                        <div style={styles.summaryItem}>
                            <span style={styles.summaryLabel}>
                                Confirmed Bookings
                            </span>

                            <strong style={styles.summaryValue}>
                                {stats.bookings.confirmed}
                            </strong>

                            <span style={styles.summaryHint}>
                                Successfully confirmed
                            </span>
                        </div>

                        <div style={styles.summaryItem}>
                            <span style={styles.summaryLabel}>
                                Pending Payments
                            </span>

                            <strong style={styles.summaryValue}>
                                {stats.payments.pending}
                            </strong>

                            <span style={styles.summaryHint}>
                                Awaiting completion
                            </span>
                        </div>
                    </div>
                </section>

                {/* FOOTER */}

                <footer style={styles.footer}>
                    <span style={styles.footerBrand}>
                        SAHA YATRA
                    </span>

                    <span style={styles.footerDivider}>·</span>

                    <span>
                        Admin Control Panel
                    </span>
                </footer>

            </div>

            {/* RESPONSIVE STYLES */}

            <style>{`
                .admin-dashboard-card {
                    transition: transform 0.2s ease,
                                border-color 0.2s ease,
                                background 0.2s ease;
                }

                .admin-dashboard-card:hover {
                    transform: translateY(-4px);
                    border-color: #18c58f !important;
                    background: #1c2a42 !important;
                }

                @media (max-width: 650px) {
                    .admin-dashboard-container {
                        padding: 25px 16px !important;
                    }

                    .admin-dashboard-heading {
                        font-size: 27px !important;
                    }

                    .admin-dashboard-grid {
                        grid-template-columns: 1fr !important;
                    }

                    .admin-dashboard-summary {
                        grid-template-columns: repeat(2, 1fr) !important;
                    }
                }

                @media (max-width: 380px) {
                    .admin-dashboard-summary {
                        grid-template-columns: 1fr !important;
                    }
                }
            `}</style>
        </div>
    );
}

const styles = {
    page: {
        minHeight: "100vh",
        background: "#0b1120",
        color: "#f1f5f9",
        fontFamily: '"Inter", "Segoe UI", Arial, sans-serif',
        padding: "0"
    },

    container: {
        maxWidth: "1250px",
        margin: "0 auto",
        padding: "42px 25px 25px"
    },

    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "22px",
        paddingBottom: "30px",
        borderBottom: "1px solid #29374d",
        marginBottom: "35px"
    },

    eyebrow: {
        color: "#18c58f",
        fontSize: "10px",
        fontWeight: "800",
        letterSpacing: "2px",
        marginBottom: "12px"
    },

    heading: {
        fontSize: "32px",
        fontWeight: "750",
        letterSpacing: "-1px",
        color: "#f1f5f9",
        margin: "0 0 9px"
    },

    subtitle: {
        fontSize: "14px",
        color: "#a7b3c5",
        margin: 0,
        lineHeight: 1.6
    },

    adminBadge: {
        display: "inline-flex",
        alignItems: "center",
        gap: "9px",
        background: "rgba(24,197,143,0.1)",
        border: "1px solid rgba(24,197,143,0.25)",
        color: "#18c58f",
        padding: "10px 15px",
        borderRadius: "8px",
        fontSize: "11px",
        fontWeight: "800",
        letterSpacing: "1px"
    },

    adminDot: {
        width: "8px",
        height: "8px",
        borderRadius: "50%",
        background: "#18c58f",
        boxShadow: "0 0 10px rgba(24,197,143,0.5)"
    },

    section: {
        marginBottom: "40px"
    },

    sectionHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "15px",
        marginBottom: "23px"
    },

    sectionHeading: {
        fontSize: "20px",
        fontWeight: "700",
        color: "#f1f5f9",
        margin: "0 0 6px"
    },

    sectionSubtitle: {
        color: "#7f8da3",
        fontSize: "13px",
        margin: 0
    },

    liveBadge: {
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        color: "#18c58f",
        background: "rgba(24,197,143,0.08)",
        border: "1px solid rgba(24,197,143,0.17)",
        padding: "8px 12px",
        borderRadius: "7px",
        fontSize: "11px",
        fontWeight: "700"
    },

    liveDot: {
        width: "7px",
        height: "7px",
        borderRadius: "50%",
        background: "#18c58f"
    },

    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(235px, 1fr))",
        gap: "18px"
    },

    card: {
        background: "#172238",
        border: "1px solid #29374d",
        borderRadius: "13px",
        padding: "22px",
        minWidth: 0,
        transition: "all 0.2s ease"
    },

    revenueCard: {
        background: "linear-gradient(145deg, #172f36, #172238)",
        border: "1px solid rgba(24,197,143,0.3)"
    },

    cardTop: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px"
    },

    cardCategory: {
        fontSize: "9px",
        fontWeight: "800",
        letterSpacing: "1.5px",
        color: "#7f8da3"
    },

    cardIcon: {
        width: "36px",
        height: "36px",
        borderRadius: "9px",
        background: "rgba(24,197,143,0.1)",
        color: "#18c58f",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "12px",
        fontWeight: "800"
    },

    revenueIcon: {
        background: "rgba(24,197,143,0.18)",
        color: "#35e0ac",
        fontSize: "18px"
    },

    cardTitle: {
        fontSize: "14px",
        fontWeight: "600",
        color: "#a7b3c5",
        margin: "0 0 12px"
    },

    cardValue: {
        fontSize: "31px",
        fontWeight: "750",
        letterSpacing: "-0.8px",
        color: "#f1f5f9",
        margin: "0 0 18px",
        overflowWrap: "anywhere"
    },

    revenueValue: {
        color: "#35e0ac"
    },

    cardDivider: {
        height: "1px",
        background: "#29374d",
        marginBottom: "13px"
    },

    cardDetail: {
        fontSize: "11px",
        color: "#7f8da3",
        margin: 0,
        lineHeight: 1.5
    },

    summarySection: {
        background: "#111a2d",
        border: "1px solid #29374d",
        borderRadius: "14px",
        padding: "25px",
        marginTop: "38px"
    },

    summaryHeader: {
        marginBottom: "24px"
    },

    summaryGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
        gap: "15px"
    },

    summaryItem: {
        display: "flex",
        flexDirection: "column",
        gap: "9px",
        padding: "17px",
        background: "#172238",
        border: "1px solid #29374d",
        borderRadius: "10px",
        minWidth: 0
    },

    summaryLabel: {
        fontSize: "11px",
        color: "#a7b3c5",
        fontWeight: "600"
    },

    summaryValue: {
        fontSize: "25px",
        color: "#18c58f",
        fontWeight: "750"
    },

    summaryHint: {
        fontSize: "10px",
        color: "#7f8da3"
    },

    footer: {
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "9px",
        color: "#65738a",
        fontSize: "11px",
        padding: "35px 0 15px"
    },

    footerBrand: {
        color: "#18c58f",
        fontWeight: "800",
        letterSpacing: "1.5px"
    },

    footerDivider: {
        color: "#18c58f",
        fontSize: "17px"
    },

    messagePage: {
        minHeight: "75vh",
        background: "#0b1120",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "30px 20px",
        textAlign: "center",
        color: "#f1f5f9"
    },

    loader: {
        width: "42px",
        height: "42px",
        border: "3px solid #29374d",
        borderTop: "3px solid #18c58f",
        borderRadius: "50%",
        animation: "adminSpin 0.8s linear infinite",
        marginBottom: "20px"
    },

    loadingTitle: {
        fontSize: "19px",
        margin: "0 0 8px"
    },

    loadingText: {
        color: "#7f8da3",
        fontSize: "13px",
        margin: 0
    },

    errorIcon: {
        width: "52px",
        height: "52px",
        borderRadius: "50%",
        background: "rgba(248,113,113,0.12)",
        color: "#f87171",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "27px",
        fontWeight: "800",
        marginBottom: "17px"
    },

    errorTitle: {
        fontSize: "21px",
        color: "#f1f5f9",
        margin: "0 0 10px"
    },

    errorText: {
        color: "#f87171",
        fontSize: "13px",
        margin: "0 0 20px",
        maxWidth: "500px",
        overflowWrap: "anywhere"
    },

    button: {
        padding: "11px 22px",
        background: "#18c58f",
        color: "#071b16",
        border: "none",
        borderRadius: "8px",
        fontWeight: "700",
        fontSize: "13px",
        cursor: "pointer"
    }
};

export default AdminDashboard;