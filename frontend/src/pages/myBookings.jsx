import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

const MyBookings = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [cancellingId, setCancellingId] = useState(null);

    // Review states
    const [ratings, setRatings] = useState({});
    const [comments, setComments] = useState({});
    const [reviewingId, setReviewingId] = useState(null);
    const [reviewedBookings, setReviewedBookings] = useState({});

    // FETCH ALL BOOKINGS
    const fetchBookings = async () => {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("token");

            const response = await API.get("/bookings/my-bookings", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setBookings(response.data.bookings || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch bookings."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, []);

    // CANCEL BOOKING
    const handleCancelBooking = async (bookingId) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) return;

        try {
            setCancellingId(bookingId);

            const token = localStorage.getItem("token");

            const response = await API.patch(
                `/bookings/cancel/${bookingId}`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(
                `${response.data.message}\nSeats restored: ${response.data.restoredSeats}`
            );

            await fetchBookings();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to cancel booking."
            );
        } finally {
            setCancellingId(null);
        }
    };

    // SUBMIT DRIVER REVIEW
    const handleSubmitReview = async (booking) => {
        const ride = booking.ride;
        const rating = ratings[booking._id];
        const comment = comments[booking._id] || "";

        if (!rating) {
            alert("Please select a star rating.");
            return;
        }

        if (!ride?._id) {
            alert("Ride details are unavailable.");
            return;
        }

        try {
            setReviewingId(booking._id);

            const token = localStorage.getItem("token");

            const response = await API.post(
                "/reviews",
                {
                    rideId: ride._id,
                    rating: Number(rating),
                    comment: comment.trim()
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(response.data.message);

            setReviewedBookings(prev => ({
                ...prev,
                [booking._id]: true
            }));

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to submit review."
            );
        } finally {
            setReviewingId(null);
        }
    };

    // SEPARATE BOOKING CATEGORIES
    const upcomingBookings = bookings.filter(
        booking =>
            booking.status === "confirmed" &&
            booking.ride &&
            booking.ride.status !== "completed" &&
            booking.ride.status !== "cancelled"
    );

    const completedBookings = bookings.filter(
        booking =>
            booking.status === "completed" ||
            booking.ride?.status === "completed"
    );

    const cancelledBookings = bookings.filter(
        booking =>
            booking.status === "cancelled" ||
            booking.ride?.status === "cancelled"
    );

    // BOOKING CARD
    const renderBookingCard = (booking) => {
        const ride = booking.ride;

        const isCompleted =
            booking.status === "completed" ||
            ride?.status === "completed";

        const driverId =
            typeof ride?.driver === "object"
                ? ride.driver?._id
                : ride?.driver;

        const driverName =
            typeof ride?.driver === "object"
                ? ride.driver?.fullName
                : null;

        const canChat =
            booking.status === "confirmed" &&
            ride &&
            ride.status !== "cancelled" &&
            ride.status !== "completed";

        return (
            <div className="booking-card" key={booking._id}>

                {/* Booking Header */}
                <div className="booking-card-header">
                    <h3>Ride Booking</h3>

                    <span className={`booking-status ${booking.status}`}>
                        {booking.status}
                    </span>
                </div>

                {ride ? (
                    <>

                        {/* Route */}
                        <div className="booking-route">
                            <h3>{ride.pickup}</h3>
                            <span>↓</span>
                            <h3>{ride.destination}</h3>
                        </div>

                        {/* Ride Details */}
                        <div className="booking-details">

                            <p>
                                <strong>Departure:</strong>{" "}
                                {new Date(
                                    ride.departureDate
                                ).toLocaleString("en-IN")}
                            </p>

                            <p>
                                <strong>Driver:</strong>{" "}

                                {driverId ? (
                                    <Link
                                        to={`/driver/${driverId}`}
                                        style={{
                                            color: "#2563eb",
                                            fontWeight: "600",
                                            textDecoration: "none"
                                        }}
                                    >
                                        {driverName || "View Driver Profile"}
                                    </Link>
                                ) : (
                                    driverName || "Unavailable"
                                )}
                            </p>

                            <p>
                                <strong>Vehicle:</strong>{" "}
                                {ride.vehicle}
                            </p>

                            <p>
                                <strong>Seats Booked:</strong>{" "}
                                {booking.seatsBooked}
                            </p>

                            <p>
                                <strong>Total Fare:</strong>{" "}
                                ₹{booking.totalFare}
                            </p>

                            <p>
                                <strong>Live Tracking:</strong>{" "}
                                {ride.liveStatus || "inactive"}
                            </p>

                            <p>
                                <strong>Ride Status:</strong>{" "}
                                {ride.status}
                            </p>

                        </div>

                        {/* CHAT AND TRACK DRIVER */}
                        {canChat && (

                            <div style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "10px",
                                marginTop: "12px",
                                marginBottom: "12px"
                            }}>

                                <Link
                                    to={`/chat/${ride._id}`}
                                    style={{
                                        flex: "1",
                                        display: "inline-block",
                                        backgroundColor: "#7c3aed",
                                        color: "#ffffff",
                                        padding: "12px 15px",
                                        borderRadius: "8px",
                                        textDecoration: "none",
                                        fontWeight: "600",
                                        textAlign: "center"
                                    }}
                                >
                                    💬 Chat with Driver
                                </Link>

                                <Link
                                    to={`/live-tracking/${ride._id}`}
                                    style={{
                                        flex: "1",
                                        display: "inline-block",
                                        backgroundColor: "#2563eb",
                                        color: "#ffffff",
                                        padding: "12px 15px",
                                        borderRadius: "8px",
                                        textDecoration: "none",
                                        fontWeight: "600",
                                        textAlign: "center"
                                    }}
                                >
                                    📍 Track Driver
                                </Link>

                            </div>
                        )}

                    </>
                ) : (
                    <p>Ride details are no longer available.</p>
                )}

                {/* Booking Date */}
                <p className="booking-date">
                    Booked on:{" "}
                    {new Date(
                        booking.createdAt
                    ).toLocaleDateString("en-IN")}
                </p>

                {/* CANCEL BOOKING */}
                {booking.status === "confirmed" &&
                    ride?.status !== "completed" &&
                    ride?.status !== "cancelled" &&
                    new Date(ride?.departureDate) > new Date() && (

                    <button
                        className="cancel-booking-btn"
                        onClick={() =>
                            handleCancelBooking(booking._id)
                        }
                        disabled={cancellingId === booking._id}
                    >
                        {cancellingId === booking._id
                            ? "Cancelling..."
                            : "Cancel Booking"}
                    </button>
                )}

                {/* DRIVER RATING AND REVIEW */}
                {isCompleted && ride?.driver && (

                    <div
                        style={{
                            marginTop: "20px",
                            padding: "18px",
                            backgroundColor: "#f8fafc",
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0"
                        }}
                    >

                        {reviewedBookings[booking._id] ? (

                            <div style={{ color: "#16a34a" }}>
                                <h3>✓ Review Submitted</h3>
                                <p>Thank you for sharing your experience!</p>
                            </div>

                        ) : (

                            <>

                                <h3 style={{ marginBottom: "12px" }}>
                                    ⭐ Rate Your Driver
                                </h3>

                                <p style={{ marginBottom: "12px" }}>
                                    How was your experience with{" "}
                                    <strong>
                                        {driverName || "your driver"}
                                    </strong>?
                                </p>

                                {/* Star Rating */}
                                <div
                                    style={{
                                        display: "flex",
                                        gap: "8px",
                                        marginBottom: "15px"
                                    }}
                                >

                                    {[1, 2, 3, 4, 5].map((star) => (

                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() =>
                                                setRatings(prev => ({
                                                    ...prev,
                                                    [booking._id]: star
                                                }))
                                            }
                                            style={{
                                                border: "none",
                                                background: "transparent",
                                                fontSize: "30px",
                                                cursor: "pointer",
                                                color:
                                                    star <=
                                                    (ratings[booking._id] || 0)
                                                        ? "#f59e0b"
                                                        : "#cbd5e1"
                                            }}
                                        >
                                            ★
                                        </button>

                                    ))}

                                </div>

                                <p style={{
                                    marginBottom: "12px",
                                    fontSize: "14px"
                                }}>
                                    {ratings[booking._id]
                                        ? `${ratings[booking._id]} out of 5 stars`
                                        : "Select your rating"}
                                </p>

                                {/* Review Comment */}
                                <textarea
                                    placeholder="Write about your experience with the driver (optional)..."
                                    value={comments[booking._id] || ""}
                                    onChange={(e) =>
                                        setComments(prev => ({
                                            ...prev,
                                            [booking._id]: e.target.value
                                        }))
                                    }
                                    maxLength={500}
                                    rows={4}
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: "8px",
                                        resize: "vertical",
                                        boxSizing: "border-box",
                                        fontFamily: "inherit"
                                    }}
                                />

                                <p style={{
                                    textAlign: "right",
                                    fontSize: "12px",
                                    color: "#64748b",
                                    marginTop: "5px"
                                }}>
                                    {(comments[booking._id] || "").length}/500
                                </p>

                                {/* Submit Review */}
                                <button
                                    onClick={() =>
                                        handleSubmitReview(booking)
                                    }
                                    disabled={
                                        reviewingId === booking._id
                                    }
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        backgroundColor: "#16a34a",
                                        color: "#ffffff",
                                        border: "none",
                                        borderRadius: "8px",
                                        fontWeight: "600",
                                        cursor: "pointer",
                                        marginTop: "10px"
                                    }}
                                >
                                    {reviewingId === booking._id
                                        ? "Submitting Review..."
                                        : "Submit Review"}
                                </button>

                            </>

                        )}

                    </div>

                )}

            </div>
        );
    };

    // MAIN PAGE
    return (
        <div className="my-bookings-page">

            <div className="my-bookings-container">

                <Link to="/dashboard" className="back-link">
                    ← Back to Dashboard
                </Link>

                <div className="my-bookings-heading">
                    <h1>My Bookings</h1>
                    <p>Manage and view all your booked rides.</p>
                </div>

                {/* Summary */}
                <div className="booking-summary">

                    <h3>Total Bookings: {bookings.length}</h3>

                    <button
                        onClick={fetchBookings}
                        disabled={loading}
                    >
                        {loading ? "Loading..." : "Refresh"}
                    </button>

                </div>

                {/* Loading */}
                {loading && (
                    <p className="booking-message">
                        Loading your bookings...
                    </p>
                )}

                {/* Error */}
                {!loading && error && (
                    <p className="booking-error">
                        {error}
                    </p>
                )}

                {/* Empty State */}
                {!loading && !error && bookings.length === 0 && (

                    <div className="no-bookings">
                        <h3>No Bookings Yet</h3>
                        <p>You haven't booked any rides yet.</p>

                        <Link to="/find-ride">
                            Find a Ride
                        </Link>
                    </div>

                )}

                {/* Booking Sections */}
                {!loading && !error && bookings.length > 0 && (

                    <div>

                        {/* Upcoming Rides */}
                        <section style={{ marginBottom: "35px" }}>

                            <h2 style={{ marginBottom: "20px" }}>
                                🚗 Upcoming Rides ({upcomingBookings.length})
                            </h2>

                            {upcomingBookings.length > 0 ? (
                                <div className="bookings-grid">
                                    {upcomingBookings.map(renderBookingCard)}
                                </div>
                            ) : (
                                <p>No upcoming rides.</p>
                            )}

                        </section>

                        {/* Completed Rides */}
                        <section style={{ marginBottom: "35px" }}>

                            <h2 style={{ marginBottom: "20px" }}>
                                ✅ Completed Rides ({completedBookings.length})
                            </h2>

                            {completedBookings.length > 0 ? (
                                <div className="bookings-grid">
                                    {completedBookings.map(renderBookingCard)}
                                </div>
                            ) : (
                                <p>No completed rides yet.</p>
                            )}

                        </section>

                        {/* Cancelled Rides */}
                        <section style={{ marginBottom: "35px" }}>

                            <h2 style={{ marginBottom: "20px" }}>
                                ❌ Cancelled Rides ({cancelledBookings.length})
                            </h2>

                            {cancelledBookings.length > 0 ? (
                                <div className="bookings-grid">
                                    {cancelledBookings.map(renderBookingCard)}
                                </div>
                            ) : (
                                <p>No cancelled rides.</p>
                            )}

                        </section>

                    </div>

                )}

            </div>

        </div>
    );
};

export default MyBookings;