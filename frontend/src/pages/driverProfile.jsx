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
        const rounded = Math.max(0, Math.min(5, Math.round(value)));

        return (
            <span style={styles.stars}>
                {"★".repeat(rounded)}
                {"☆".repeat(5 - rounded)}
            </span>
        );
    };

    const formatDate = (date, options) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "N/A";

        return parsedDate.toLocaleDateString("en-IN", options);
    };

    if (loading) {
        return (
            <div style={styles.centerPage}>
                <div style={styles.loader}></div>

                <h3 style={styles.loadingText}>
                    Loading driver profile...
                </h3>

                <p style={styles.mutedText}>
                    Please wait while we retrieve the details.
                </p>

                <style>{`
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                `}</style>
            </div>
        );
    }

    if (error || !driver) {
        return (
            <div style={styles.centerPage}>
                <div style={styles.errorIcon}>!</div>

                <h2 style={styles.errorTitle}>
                    {error || "Driver not found"}
                </h2>

                <p style={styles.mutedText}>
                    We couldn't retrieve this driver's profile.
                </p>

                <Link to="/find-ride" style={styles.primaryButton}>
                    ← Back to Find Ride
                </Link>
            </div>
        );
    }

    const initials =
        driver.fullName?.trim().charAt(0).toUpperCase() || "D";

    return (
        <div style={styles.page}>
            <div style={styles.container}>

                <Link to="/find-ride" style={styles.backLink}>
                    <span>←</span>
                    Back to Find Ride
                </Link>

                {/* PROFILE HEADER */}

                <section style={styles.profileCard}>
                    <div style={styles.cover}>
                        <div style={styles.coverOverlay}></div>

                        <div style={styles.coverLabel}>
                            SAHA YATRA
                        </div>
                    </div>

                    <div style={styles.profileContent}>
                        <div style={styles.avatar}>
                            {initials}
                        </div>

                        <div style={styles.profileInfo}>
                            <div style={styles.nameRow}>
                                <h1 style={styles.name}>
                                    {driver.fullName}
                                </h1>

                                <span style={styles.verifiedBadge}>
                                    <span style={styles.verifiedDot}>
                                        ✓
                                    </span>
                                    Campus Member
                                </span>
                            </div>

                            <p style={styles.role}>
                                {driver.role?.toUpperCase() || "MEMBER"}
                            </p>

                            <p style={styles.joined}>
                                Member since{" "}
                                <span style={styles.joinedDate}>
                                    {formatDate(driver.joinedAt, {
                                        month: "long",
                                        year: "numeric"
                                    })}
                                </span>
                            </p>
                        </div>

                        <div style={styles.profileStatus}>
                            <span style={styles.statusDot}></span>
                            <span>Community Profile</span>
                        </div>
                    </div>
                </section>

                {/* DRIVER STATISTICS */}

                <section style={styles.statsGrid}>
                    <div style={styles.statCard}>
                        <div style={styles.statTop}>
                            <span style={styles.statLabel}>
                                Average Rating
                            </span>

                            <span style={styles.statSymbol}>★</span>
                        </div>

                        <h2 style={styles.statNumber}>
                            {Number(rating).toFixed(1)}
                            <span style={styles.statSuffix}>/ 5</span>
                        </h2>

                        <div style={styles.statBottom}>
                            {renderStars(rating)}

                            <span style={styles.statHint}>
                                Passenger rating
                            </span>
                        </div>
                    </div>

                    <div style={styles.statCard}>
                        <div style={styles.statTop}>
                            <span style={styles.statLabel}>
                                Total Reviews
                            </span>

                            <span style={styles.statSymbol}>▤</span>
                        </div>

                        <h2 style={styles.statNumber}>
                            {totalReviews}
                        </h2>

                        <p style={styles.statDescription}>
                            Passenger feedback received
                        </p>
                    </div>

                    <div style={styles.statCard}>
                        <div style={styles.statTop}>
                            <span style={styles.statLabel}>
                                Campus Role
                            </span>

                            <span style={styles.statSymbol}>◎</span>
                        </div>

                        <h2 style={styles.roleNumber}>
                            {driver.role === "faculty"
                                ? "Faculty"
                                : driver.role === "admin"
                                    ? "Admin"
                                    : "Student"}
                        </h2>

                        <p style={styles.statDescription}>
                            SAHA YATRA member
                        </p>
                    </div>
                </section>

                {/* PASSENGER REVIEWS */}

                <section style={styles.reviewsSection}>
                    <div style={styles.sectionHeader}>
                        <div>
                            <div style={styles.sectionEyebrow}>
                                DRIVER FEEDBACK
                            </div>

                            <h2 style={styles.sectionTitle}>
                                Passenger Reviews
                            </h2>

                            <p style={styles.sectionSubtitle}>
                                Experiences shared by passengers who travelled
                                with this driver.
                            </p>
                        </div>

                        <div style={styles.reviewBadge}>
                            {totalReviews} Reviews
                        </div>
                    </div>

                    {reviews.length === 0 ? (
                        <div style={styles.emptyBox}>
                            <div style={styles.emptyIcon}>▤</div>

                            <h3 style={styles.emptyTitle}>
                                No Reviews Yet
                            </h3>

                            <p style={styles.emptyText}>
                                This driver hasn't received any passenger
                                reviews yet. Feedback will appear here after
                                passengers share their experiences.
                            </p>
                        </div>
                    ) : (
                        <div style={styles.reviewGrid}>
                            {reviews.map((review) => (
                                <article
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
                                                    {formatDate(
                                                        review.createdAt,
                                                        {
                                                            day: "numeric",
                                                            month: "short",
                                                            year: "numeric"
                                                        }
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div style={styles.ratingPill}>
                                            ★ {review.rating}/5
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
                                            <span style={styles.rideIcon}>
                                                ↗
                                            </span>

                                            <div style={styles.rideRoute}>
                                                <span style={styles.rideLabel}>
                                                    TRAVEL ROUTE
                                                </span>

                                                <span style={styles.rideText}>
                                                    {review.ride.pickup}
                                                    {" → "}
                                                    {review.ride.destination}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <div style={styles.footer}>
                    <span>SAHA YATRA</span>
                    <span style={styles.footerDivider}>·</span>
                    <span>Trusted campus travel community</span>
                </div>
            </div>

            <style>{`
                @keyframes spin {
                    to {
                        transform: rotate(360deg);
                    }
                }

                @media (max-width: 650px) {
                    .driver-profile-content {
                        padding: 0 20px 24px !important;
                        gap: 15px !important;
                    }

                    .driver-profile-name {
                        font-size: 25px !important;
                    }

                    .driver-profile-status {
                        width: 100%;
                        margin-top: 5px;
                    }
                }
            `}</style>
        </div>
    );
};

const styles = {
    page: {
        minHeight: "100vh",
        background: "#0b1120",
        padding: "55px 20px 25px",
        fontFamily: "Arial, sans-serif",
        color: "#f1f5f9",
        position: "relative"
    },

    container: {
        maxWidth: "1100px",
        margin: "0 auto"
    },

    centerPage: {
        minHeight: "80vh",
        background: "#0b1120",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px",
        padding: "25px",
        color: "#f1f5f9",
        textAlign: "center"
    },

    loader: {
        width: "42px",
        height: "42px",
        border: "3px solid #29374d",
        borderTop: "3px solid #18c58f",
        borderRadius: "50%",
        animation: "spin 0.8s linear infinite"
    },

    loadingText: {
        fontSize: "19px",
        margin: "12px 0 0"
    },

    mutedText: {
        color: "#7f8da3",
        fontSize: "14px",
        margin: 0,
        lineHeight: 1.6
    },

    errorIcon: {
        width: "55px",
        height: "55px",
        borderRadius: "50%",
        background: "rgba(248,113,113,0.12)",
        color: "#f87171",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "28px",
        fontWeight: "bold"
    },

    errorTitle: {
        fontSize: "22px",
        margin: "10px 0 0"
    },

    primaryButton: {
        display: "inline-block",
        padding: "12px 20px",
        background: "#18c58f",
        color: "#071b16",
        borderRadius: "9px",
        textDecoration: "none",
        fontWeight: "700",
        marginTop: "12px"
    },

    backLink: {
        display: "inline-flex",
        alignItems: "center",
        gap: "9px",
        color: "#a7b3c5",
        textDecoration: "none",
        fontSize: "14px",
        fontWeight: "600",
        marginBottom: "22px"
    },

    profileCard: {
        background: "#172238",
        border: "1px solid #29374d",
        borderRadius: "16px",
        overflow: "hidden",
        position: "relative"
    },

    cover: {
        height: "145px",
        position: "relative",
        zIndex: 1,
        overflow: "hidden",
        background: "linear-gradient(115deg, #142d36 0%, #183b43 45%, #172238 100%)"
    },

    coverOverlay: {
        position: "absolute",
        inset: 0,
        background: "radial-gradient(circle at 80% 20%, rgba(24,197,143,0.19), transparent 40%)"
    },

    coverLabel: {
        position: "absolute",
        right: "28px",
        top: "25px",
        color: "rgba(255,255,255,0.35)",
        fontSize: "13px",
        fontWeight: "800",
        letterSpacing: "3px"
    },

    profileContent: {
        display: "flex",
        alignItems: "center",
        gap: "25px",
        padding: "0 32px 28px",
        flexWrap: "wrap",
        position: "relative",
        zIndex: 2
    },

    avatar: {
        width: "108px",
        height: "108px",
        minWidth: "108px",
        borderRadius: "50%",
        background: "#1c3d40",
        color: "#18c58f",
        fontSize: "43px",
        fontWeight: "700",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "6px solid #172238",
        marginTop: "-54px",
        flexShrink: 0,
        position: "relative",
        zIndex: 3
    },

    profileInfo: {
        flex: 1,
        minWidth: "200px",
        paddingTop: "12px"
    },

    nameRow: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap"
    },

    name: {
        fontSize: "29px",
        fontWeight: "700",
        letterSpacing: "-0.7px",
        margin: "0"
    },

    verifiedBadge: {
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        background: "rgba(24,197,143,0.12)",
        color: "#18c58f",
        border: "1px solid rgba(24,197,143,0.2)",
        padding: "6px 11px",
        borderRadius: "20px",
        fontSize: "11px",
        fontWeight: "700"
    },

    verifiedDot: {
        fontSize: "12px"
    },

    role: {
        color: "#18c58f",
        fontWeight: "700",
        fontSize: "12px",
        letterSpacing: "1.3px",
        margin: "10px 0 7px"
    },

    joined: {
        color: "#7f8da3",
        fontSize: "13px",
        margin: 0
    },

    joinedDate: {
        color: "#cbd5e1",
        fontWeight: "600"
    },

    profileStatus: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        color: "#a7b3c5",
        fontSize: "12px",
        background: "#111a2d",
        border: "1px solid #29374d",
        padding: "9px 13px",
        borderRadius: "8px"
    },

    statusDot: {
        width: "7px",
        height: "7px",
        borderRadius: "50%",
        background: "#18c58f"
    },

    statsGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
        gap: "17px",
        marginTop: "22px"
    },

    statCard: {
        background: "#172238",
        border: "1px solid #29374d",
        borderRadius: "13px",
        padding: "21px"
    },

    statTop: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
    },

    statLabel: {
        color: "#a7b3c5",
        fontSize: "13px",
        fontWeight: "600"
    },

    statSymbol: {
        color: "#18c58f",
        background: "rgba(24,197,143,0.1)",
        width: "32px",
        height: "32px",
        borderRadius: "8px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "19px"
    },

    statNumber: {
        fontSize: "32px",
        fontWeight: "700",
        color: "#f1f5f9",
        margin: "18px 0 10px"
    },

    statSuffix: {
        color: "#7f8da3",
        fontSize: "14px",
        fontWeight: "500"
    },

    roleNumber: {
        fontSize: "25px",
        fontWeight: "700",
        color: "#f1f5f9",
        margin: "20px 0 14px"
    },

    statBottom: {
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "10px"
    },

    stars: {
        color: "#f5b942",
        letterSpacing: "2px",
        fontSize: "16px"
    },

    statHint: {
        color: "#7f8da3",
        fontSize: "11px"
    },

    statDescription: {
        color: "#7f8da3",
        fontSize: "12px",
        margin: "0"
    },

    reviewsSection: {
        marginTop: "42px"
    },

    sectionHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "15px",
        marginBottom: "22px"
    },

    sectionEyebrow: {
        color: "#18c58f",
        fontSize: "10px",
        fontWeight: "800",
        letterSpacing: "1.7px",
        marginBottom: "8px"
    },

    sectionTitle: {
        fontSize: "24px",
        fontWeight: "700",
        letterSpacing: "-0.5px",
        margin: "0 0 8px"
    },

    sectionSubtitle: {
        color: "#7f8da3",
        fontSize: "13px",
        lineHeight: "1.6",
        margin: 0
    },

    reviewBadge: {
        background: "rgba(24,197,143,0.1)",
        border: "1px solid rgba(24,197,143,0.2)",
        color: "#18c58f",
        padding: "8px 13px",
        borderRadius: "8px",
        fontSize: "12px",
        fontWeight: "700"
    },

    reviewGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: "17px"
    },

    reviewCard: {
        background: "#172238",
        border: "1px solid #29374d",
        borderRadius: "13px",
        padding: "21px"
    },

    reviewTop: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "10px",
        flexWrap: "wrap"
    },

    reviewerInfo: {
        display: "flex",
        alignItems: "center",
        gap: "11px"
    },

    reviewerAvatar: {
        width: "42px",
        height: "42px",
        borderRadius: "50%",
        background: "#20334a",
        color: "#18c58f",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: "700",
        fontSize: "17px",
        flexShrink: 0
    },

    reviewerName: {
        fontSize: "14px",
        fontWeight: "700",
        color: "#f1f5f9",
        margin: "0 0 5px"
    },

    reviewDate: {
        fontSize: "11px",
        color: "#7f8da3",
        margin: 0
    },

    ratingPill: {
        background: "rgba(245,185,66,0.1)",
        color: "#f5b942",
        border: "1px solid rgba(245,185,66,0.17)",
        padding: "7px 10px",
        borderRadius: "7px",
        fontSize: "12px",
        fontWeight: "700"
    },

    reviewStars: {
        marginTop: "19px"
    },

    comment: {
        color: "#a7b3c5",
        lineHeight: "1.75",
        fontSize: "13px",
        marginTop: "12px",
        minHeight: "45px"
    },

    rideInfo: {
        display: "flex",
        gap: "11px",
        alignItems: "center",
        background: "#111a2d",
        border: "1px solid #29374d",
        padding: "12px",
        borderRadius: "9px",
        marginTop: "17px"
    },

    rideIcon: {
        width: "30px",
        height: "30px",
        borderRadius: "7px",
        background: "rgba(24,197,143,0.1)",
        color: "#18c58f",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "17px",
        flexShrink: 0
    },

    rideRoute: {
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        minWidth: 0
    },

    rideLabel: {
        color: "#7f8da3",
        fontSize: "9px",
        fontWeight: "700",
        letterSpacing: "1px"
    },

    rideText: {
        color: "#cbd5e1",
        fontSize: "12px",
        lineHeight: "1.5",
        overflowWrap: "anywhere"
    },

    emptyBox: {
        background: "#172238",
        border: "1px solid #29374d",
        borderRadius: "13px",
        padding: "55px 20px",
        textAlign: "center"
    },

    emptyIcon: {
        width: "55px",
        height: "55px",
        borderRadius: "14px",
        background: "rgba(24,197,143,0.1)",
        color: "#18c58f",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "25px",
        margin: "0 auto 17px"
    },

    emptyTitle: {
        color: "#f1f5f9",
        fontSize: "18px",
        margin: "0 0 9px"
    },

    emptyText: {
        color: "#7f8da3",
        fontSize: "13px",
        lineHeight: "1.7",
        maxWidth: "430px",
        margin: "0 auto"
    },

    footer: {
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "9px",
        color: "#65738a",
        fontSize: "11px",
        padding: "35px 0 10px",
        letterSpacing: "0.3px"
    },

    footerDivider: {
        color: "#18c58f",
        fontSize: "18px"
    }
};

export default DriverProfile;