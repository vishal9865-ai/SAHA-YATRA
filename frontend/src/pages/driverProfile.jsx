import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import API from "../services/api";

const DriverProfile = () => {
    const { driverId } = useParams();

    const [driver, setDriver] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [rating, setRating] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDriverProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const profileResponse = await API.get(
                    `/auth/profile/${driverId}`
                );

                setDriver(profileResponse.data.driver);

                try {
                    const reviewResponse = await API.get(
                        `/reviews/driver/${driverId}`
                    );

                    setReviews(reviewResponse.data.reviews || []);
                    setRating(reviewResponse.data.averageRating || 0);
                    setTotalReviews(reviewResponse.data.totalReviews || 0);

                } catch (reviewError) {
                    console.error("Unable to fetch reviews:", reviewError);
                }

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load driver profile."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchDriverProfile();
    }, [driverId]);

    const renderStars = (value) => {
        const rounded = Math.round(value);

        return (
            <span style={styles.stars}>
                {"★".repeat(rounded)}
                {"☆".repeat(5 - rounded)}
            </span>
        );
    };

    if (loading) {
        return (
            <div style={styles.center}>
                <div style={styles.loader}></div>
                <h3>Loading driver profile...</h3>
            </div>
        );
    }

    if (error || !driver) {
        return (
            <div style={styles.center}>
                <h2>{error || "Driver not found"}</h2>

                <Link to="/find-ride" style={styles.backButton}>
                    ← Back to Find Ride
                </Link>
            </div>
        );
    }

    return (
        <div style={styles.page}>

            <div style={styles.container}>

                {/* BACK BUTTON */}

                <Link to="/find-ride" style={styles.backLink}>
                    ← Back to Find Ride
                </Link>

                {/* PROFILE HEADER */}

                <div style={styles.profileCard}>

                    <div style={styles.cover}></div>

                    <div style={styles.profileContent}>

                        <div style={styles.avatar}>
                            {driver.fullName?.charAt(0).toUpperCase()}
                        </div>

                        <div style={styles.profileInfo}>

                            <div style={styles.nameRow}>
                                <h1 style={styles.name}>
                                    {driver.fullName}
                                </h1>

                                <span style={styles.verifiedBadge}>
                                    ✓ Campus Member
                                </span>
                            </div>

                            <p style={styles.role}>
                                {driver.role?.toUpperCase()}
                            </p>

                            <p style={styles.joined}>
                                Member since{" "}
                                {driver.joinedAt
                                    ? new Date(
                                        driver.joinedAt
                                    ).toLocaleDateString("en-IN", {
                                        month: "long",
                                        year: "numeric"
                                    })
                                    : "N/A"}
                            </p>

                        </div>

                    </div>

                </div>

                {/* RATING SUMMARY */}

                <div style={styles.statsGrid}>

                    <div style={styles.statCard}>
                        <span style={styles.statIcon}>⭐</span>

                        <h2 style={styles.statNumber}>
                            {rating.toFixed(1)}
                        </h2>

                        <p style={styles.statLabel}>
                            Average Rating
                        </p>

                        {renderStars(rating)}
                    </div>

                    <div style={styles.statCard}>
                        <span style={styles.statIcon}>💬</span>

                        <h2 style={styles.statNumber}>
                            {totalReviews}
                        </h2>

                        <p style={styles.statLabel}>
                            Total Reviews
                        </p>
                    </div>

                    <div style={styles.statCard}>
                        <span style={styles.statIcon}>🎓</span>

                        <h2 style={styles.statNumber}>
                            {driver.role === "faculty"
                                ? "Faculty"
                                : "Student"}
                        </h2>

                        <p style={styles.statLabel}>
                            Campus Role
                        </p>
                    </div>

                </div>

                {/* REVIEWS SECTION */}

                <section style={styles.reviewsSection}>

                    <div style={styles.sectionHeader}>
                        <div>
                            <h2 style={styles.sectionTitle}>
                                Passenger Reviews
                            </h2>

                            <p style={styles.sectionSubtitle}>
                                Experiences shared by passengers who travelled with this driver.
                            </p>
                        </div>

                        <span style={styles.reviewBadge}>
                            {totalReviews} Reviews
                        </span>
                    </div>

                    {reviews.length === 0 ? (

                        <div style={styles.emptyBox}>
                            <div style={styles.emptyIcon}>💬</div>

                            <h3>No Reviews Yet</h3>

                            <p>
                                This driver hasn't received any passenger reviews yet.
                            </p>
                        </div>

                    ) : (

                        <div style={styles.reviewGrid}>

                            {reviews.map((review) => (

                                <div
                                    key={review._id}
                                    style={styles.reviewCard}
                                >

                                    <div style={styles.reviewTop}>

                                        <div style={styles.reviewerInfo}>

                                            <div style={styles.reviewerAvatar}>
                                                {review.reviewer?.fullName
                                                    ?.charAt(0)
                                                    .toUpperCase() || "P"}
                                            </div>

                                            <div>
                                                <h3 style={styles.reviewerName}>
                                                    {review.reviewer?.fullName ||
                                                        "Passenger"}
                                                </h3>

                                                <p style={styles.reviewDate}>
                                                    {new Date(
                                                        review.createdAt
                                                    ).toLocaleDateString("en-IN", {
                                                        day: "numeric",
                                                        month: "short",
                                                        year: "numeric"
                                                    })}
                                                </p>
                                            </div>

                                        </div>

                                        <div style={styles.ratingPill}>
                                            ⭐ {review.rating}/5
                                        </div>

                                    </div>

                                    <div style={styles.reviewStars}>
                                        {renderStars(review.rating)}
                                    </div>

                                    <p style={styles.comment}>
                                        {review.comment ||
                                            "Passenger left a rating without a written comment."}
                                    </p>

                                    {review.ride && (
                                        <div style={styles.rideInfo}>
                                            <span>🚗</span>

                                            <span>
                                                {review.ride.pickup}
                                                {" → "}
                                                {review.ride.destination}
                                            </span>
                                        </div>
                                    )}

                                </div>

                            ))}

                        </div>

                    )}

                </section>

            </div>

        </div>
    );
};

const styles = {
    page: {
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "35px 16px",
        fontFamily: "Arial, sans-serif",
        color: "#1e293b"
    },

    container: {
        maxWidth: "1050px",
        margin: "0 auto"
    },

    center: {
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap: "18px"
    },

    loader: {
        width: "40px",
        height: "40px",
        border: "4px solid #dbeafe",
        borderTop: "4px solid #2563eb",
        borderRadius: "50%",
        animation: "spin 1s linear infinite"
    },

    backLink: {
        display: "inline-block",
        color: "#2563eb",
        textDecoration: "none",
        fontWeight: "600",
        marginBottom: "20px"
    },

    backButton: {
        padding: "12px 20px",
        background: "#2563eb",
        color: "white",
        borderRadius: "8px",
        textDecoration: "none"
    },

    profileCard: {
        background: "#ffffff",
        borderRadius: "18px",
        overflow: "hidden",
        boxShadow: "0 5px 20px rgba(15,23,42,0.06)"
    },

    cover: {
        height: "145px",
        background: "linear-gradient(120deg, #1d4ed8, #38bdf8)"
    },

    profileContent: {
        display: "flex",
        alignItems: "center",
        gap: "25px",
        padding: "0 35px 30px",
        flexWrap: "wrap"
    },

    avatar: {
        width: "110px",
        height: "110px",
        borderRadius: "50%",
        background: "#2563eb",
        color: "#ffffff",
        fontSize: "48px",
        fontWeight: "bold",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "6px solid white",
        marginTop: "-55px",
        flexShrink: 0
    },

    profileInfo: {
        flex: 1,
        minWidth: "200px"
    },

    nameRow: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap"
    },

    name: {
        fontSize: "27px",
        margin: "15px 0 8px"
    },

    verifiedBadge: {
        background: "#dcfce7",
        color: "#15803d",
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: "bold"
    },

    role: {
        color: "#2563eb",
        fontWeight: "bold",
        fontSize: "13px",
        margin: "5px 0"
    },

    joined: {
        color: "#64748b",
        fontSize: "14px"
    },

    statsGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: "18px",
        marginTop: "25px"
    },

    statCard: {
        background: "#ffffff",
        padding: "25px 15px",
        borderRadius: "15px",
        textAlign: "center",
        boxShadow: "0 3px 12px rgba(15,23,42,0.04)"
    },

    statIcon: {
        fontSize: "25px"
    },

    statNumber: {
        fontSize: "29px",
        margin: "12px 0 5px",
        color: "#0f172a"
    },

    statLabel: {
        color: "#64748b",
        fontSize: "14px",
        margin: "5px 0 10px"
    },

    stars: {
        color: "#f59e0b",
        letterSpacing: "2px",
        fontSize: "17px"
    },

    reviewsSection: {
        marginTop: "40px"
    },

    sectionHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "15px",
        marginBottom: "22px"
    },

    sectionTitle: {
        fontSize: "24px",
        margin: "0 0 8px"
    },

    sectionSubtitle: {
        color: "#64748b",
        fontSize: "14px",
        margin: 0
    },

    reviewBadge: {
        background: "#dbeafe",
        color: "#1d4ed8",
        padding: "8px 14px",
        borderRadius: "20px",
        fontSize: "13px",
        fontWeight: "bold"
    },

    reviewGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: "18px"
    },

    reviewCard: {
        background: "#ffffff",
        padding: "22px",
        borderRadius: "15px",
        border: "1px solid #e2e8f0",
        boxShadow: "0 3px 12px rgba(15,23,42,0.04)"
    },

    reviewTop: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "10px"
    },

    reviewerInfo: {
        display: "flex",
        alignItems: "center",
        gap: "12px"
    },

    reviewerAvatar: {
        width: "42px",
        height: "42px",
        borderRadius: "50%",
        background: "#dbeafe",
        color: "#1d4ed8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: "bold",
        fontSize: "18px"
    },

    reviewerName: {
        fontSize: "15px",
        margin: "0 0 5px"
    },

    reviewDate: {
        fontSize: "12px",
        color: "#94a3b8",
        margin: 0
    },

    ratingPill: {
        background: "#fef3c7",
        color: "#92400e",
        padding: "7px 10px",
        borderRadius: "8px",
        fontSize: "13px",
        fontWeight: "bold"
    },

    reviewStars: {
        marginTop: "18px"
    },

    comment: {
        color: "#475569",
        lineHeight: "1.7",
        fontSize: "14px",
        marginTop: "12px"
    },

    rideInfo: {
        display: "flex",
        gap: "8px",
        alignItems: "center",
        background: "#f8fafc",
        padding: "11px",
        borderRadius: "8px",
        marginTop: "15px",
        fontSize: "13px",
        color: "#475569"
    },

    emptyBox: {
        background: "#ffffff",
        borderRadius: "15px",
        padding: "50px 20px",
        textAlign: "center",
        color: "#64748b"
    },

    emptyIcon: {
        fontSize: "40px",
        marginBottom: "10px"
    }
};

export default DriverProfile;