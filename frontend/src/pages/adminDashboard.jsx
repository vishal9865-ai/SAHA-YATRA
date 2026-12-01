import { useEffect, useState } from "react";

function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchStats = async () => {
            try {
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
                detail: `${stats.users.students} Students · ${stats.users.faculty} Faculty`
            },
            {
                title: "Total Rides",
                value: stats.rides.total,
                detail: `${stats.rides.available} Available rides`
            },
            {
                title: "Active Rides",
                value: stats.rides.active,
                detail: "Currently live rides"
            },
            {
                title: "Total Bookings",
                value: stats.bookings.total,
                detail: `${stats.bookings.confirmed} Confirmed bookings`
            },
            {
                title: "Completed Bookings",
                value: stats.bookings.completed,
                detail: "Successfully completed"
            },
            {
                title: "Pending Payments",
                value: stats.payments.pending,
                detail: "Awaiting payment"
            },
            {
                title: "Total Revenue",
                value: `₹${Number(stats.payments.totalRevenue).toLocaleString("en-IN")}`,
                detail: "Successful payments"
            }
        ]
        : [];

    if (loading) {
        return (
            <div style={styles.message}>
                Loading admin dashboard...
            </div>
        );
    }

    if (error) {
        return (
            <div style={styles.error}>
                <h3>Unable to load dashboard</h3>
                <p>{error}</p>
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
        <div style={styles.container}>

            <div style={styles.header}>
                <div>
                    <h1 style={styles.heading}>Admin Dashboard</h1>
                    <p style={styles.subtitle}>
                        Welcome to SAHA YATRA administration panel.
                    </p>
                </div>

                <span style={styles.badge}>
                    ADMIN
                </span>
            </div>

            <div style={styles.section}>
                <h2 style={styles.sectionHeading}>
                    Platform Overview
                </h2>

                <div style={styles.grid}>
                    {cards.map((card, index) => (
                        <div style={styles.card} key={index}>
                            <h3 style={styles.cardTitle}>
                                {card.title}
                            </h3>

                            <p style={styles.cardValue}>
                                {card.value}
                            </p>

                            <p style={styles.cardDetail}>
                                {card.detail}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            <div style={styles.footer}>
                SAHA YATRA · Admin Control Panel
            </div>

        </div>
    );
}

const styles = {
    container: {
        padding: "30px",
        maxWidth: "1200px",
        margin: "0 auto",
        minHeight: "80vh",
        fontFamily: "Arial, sans-serif"
    },

    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "15px",
        marginBottom: "35px"
    },

    heading: {
        fontSize: "30px",
        margin: "0 0 8px",
        color: "#172554"
    },

    subtitle: {
        color: "#64748b",
        margin: 0
    },

    badge: {
        background: "#dcfce7",
        color: "#166534",
        padding: "9px 18px",
        borderRadius: "20px",
        fontWeight: "bold",
        fontSize: "13px"
    },

    section: {
        marginBottom: "35px"
    },

    sectionHeading: {
        fontSize: "21px",
        color: "#1e293b",
        marginBottom: "20px"
    },

    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "20px"
    },

    card: {
        background: "#ffffff",
        padding: "22px",
        borderRadius: "12px",
        boxShadow: "0 3px 12px rgba(0,0,0,0.08)",
        border: "1px solid #e2e8f0"
    },

    cardTitle: {
        color: "#64748b",
        fontSize: "15px",
        margin: "0 0 15px"
    },

    cardValue: {
        color: "#172554",
        fontSize: "29px",
        fontWeight: "bold",
        margin: "0 0 10px"
    },

    cardDetail: {
        color: "#64748b",
        fontSize: "13px",
        margin: 0
    },

    footer: {
        textAlign: "center",
        color: "#94a3b8",
        marginTop: "45px",
        fontSize: "13px"
    },

    message: {
        textAlign: "center",
        padding: "80px 20px",
        fontSize: "18px"
    },

    error: {
        textAlign: "center",
        padding: "60px 20px",
        color: "#b91c1c"
    },

    button: {
        padding: "10px 20px",
        background: "#172554",
        color: "#ffffff",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer"
    }
};

export default AdminDashboard;