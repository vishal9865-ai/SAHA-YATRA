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

    // FORMAT DATE
    const formatDate = (date, includeTime = false) => {
        if (!date) return "Unavailable";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Unavailable";
        }

        return parsedDate.toLocaleString(
            "en-IN",
            includeTime
                ? {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }
                : {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                }
        );
    };

    // FORMAT CURRENCY
    const formatCurrency = (amount) => {
        return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
    };

    // BOOKING CARD
    const renderBookingCard = (booking) => {
        const ride = booking.ride;

        const isCompleted =
            booking.status === "completed" ||
            ride?.status === "completed";

        const isCancelled =
            booking.status === "cancelled" ||
            ride?.status === "cancelled";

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

        const canCancel =
            booking.status === "confirmed" &&
            ride?.status !== "completed" &&
            ride?.status !== "cancelled" &&
            new Date(ride?.departureDate) > new Date();

        return (
            <article className="premium-booking-card" key={booking._id}>

                {/* CARD HEADER */}
                <div className="premium-booking-header">

                    <div>
                        <span className="booking-eyebrow">
                            SAHA YATRA BOOKING
                        </span>

                        <h3>Ride Reservation</h3>
                    </div>

                    <span
                        className={`premium-booking-status ${booking.status}`}
                    >
                        <span className="booking-status-dot"></span>
                        {booking.status}
                    </span>

                </div>

                {ride ? (
                    <>

                        {/* ROUTE */}
                        <div className="premium-booking-route">

                            <div className="booking-route-point">

                                <span className="booking-route-marker pickup"></span>

                                <div>
                                    <span className="booking-route-label">
                                        PICKUP LOCATION
                                    </span>

                                    <h3>{ride.pickup}</h3>
                                </div>

                            </div>

                            <div className="booking-route-connector">
                                <span></span>
                            </div>

                            <div className="booking-route-point">

                                <span className="booking-route-marker destination"></span>

                                <div>
                                    <span className="booking-route-label">
                                        DESTINATION
                                    </span>

                                    <h3>{ride.destination}</h3>
                                </div>

                            </div>

                        </div>

                        {/* RIDE DETAILS */}
                        <div className="premium-booking-details">

                            <div className="booking-detail-item">
                                <span>DEPARTURE</span>
                                <strong>
                                    {formatDate(ride.departureDate, true)}
                                </strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>DRIVER</span>

                                {driverId ? (
                                    <Link
                                        to={`/driver/${driverId}`}
                                        className="booking-driver-link"
                                    >
                                        {driverName || "View Driver Profile"}
                                        <span>↗</span>
                                    </Link>
                                ) : (
                                    <strong>
                                        {driverName || "Unavailable"}
                                    </strong>
                                )}
                            </div>

                            <div className="booking-detail-item">
                                <span>VEHICLE</span>
                                <strong>
                                    {ride.vehicle || "Not specified"}
                                </strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>SEATS BOOKED</span>
                                <strong>
                                    {booking.seatsBooked}
                                </strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>TOTAL FARE</span>
                                <strong className="booking-fare">
                                    {formatCurrency(booking.totalFare)}
                                </strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>LIVE TRACKING</span>
                                <strong className="booking-live-status">
                                    {ride.liveStatus || "inactive"}
                                </strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>RIDE STATUS</span>
                                <strong className={`ride-status-text ${ride.status}`}>
                                    {ride.status}
                                </strong>
                            </div>

                        </div>

                        {/* CHAT AND TRACK DRIVER */}
                        {canChat && (

                            <div className="booking-action-links">

                                <Link
                                    to={`/chat/${ride._id}`}
                                    className="booking-chat-link"
                                >
                                    <span>CHAT</span>
                                    Chat with Driver
                                    <span className="booking-action-arrow">→</span>
                                </Link>

                                <Link
                                    to={`/live-tracking/${ride._id}`}
                                    className="booking-tracking-link"
                                >
                                    <span>LIVE</span>
                                    Track Driver
                                    <span className="booking-action-arrow">→</span>
                                </Link>

                            </div>

                        )}

                    </>
                ) : (

                    <div className="booking-unavailable">
                        Ride details are no longer available.
                    </div>

                )}

                {/* BOOKING DATE */}
                <div className="booking-created-date">
                    <span>BOOKED ON</span>
                    <strong>{formatDate(booking.createdAt)}</strong>
                </div>

                {/* CANCEL BOOKING */}
                {canCancel && (

                    <button
                        className="premium-cancel-booking-btn"
                        onClick={() =>
                            handleCancelBooking(booking._id)
                        }
                        disabled={cancellingId === booking._id}
                    >
                        {cancellingId === booking._id
                            ? "Cancelling booking..."
                            : "Cancel Booking"}
                    </button>

                )}

                {/* DRIVER RATING AND REVIEW */}
                {isCompleted && ride?.driver && (

                    <div className="premium-review-section">

                        {reviewedBookings[booking._id] ? (

                            <div className="review-success">

                                <div className="review-success-mark">
                                    ✓
                                </div>

                                <div>
                                    <h3>Review Submitted</h3>
                                    <p>
                                        Thank you for sharing your experience!
                                    </p>
                                </div>

                            </div>

                        ) : (

                            <>

                                <div className="review-heading">
                                    <span className="review-eyebrow">
                                        SHARE YOUR EXPERIENCE
                                    </span>

                                    <h3>Rate Your Driver</h3>

                                    <p>
                                        How was your experience with{" "}
                                        <strong>
                                            {driverName || "your driver"}
                                        </strong>?
                                    </p>
                                </div>

                                {/* STAR RATING */}
                                <div
                                    className="premium-star-rating"
                                    role="group"
                                    aria-label="Select driver rating"
                                >

                                    {[1, 2, 3, 4, 5].map((star) => (

                                        <button
                                            key={star}
                                            type="button"
                                            aria-label={`${star} star${star > 1 ? "s" : ""}`}
                                            aria-pressed={
                                                ratings[booking._id] === star
                                            }
                                            onClick={() =>
                                                setRatings(prev => ({
                                                    ...prev,
                                                    [booking._id]: star
                                                }))
                                            }
                                            className={
                                                star <= (ratings[booking._id] || 0)
                                                    ? "selected"
                                                    : ""
                                            }
                                        >
                                            ★
                                        </button>

                                    ))}

                                </div>

                                <p className="review-rating-caption">
                                    {ratings[booking._id]
                                        ? `${ratings[booking._id]} out of 5 stars selected`
                                        : "Select your rating"}
                                </p>

                                {/* REVIEW COMMENT */}
                                <label className="review-comment-label">
                                    YOUR REVIEW
                                </label>

                                <textarea
                                    className="premium-review-textarea"
                                    placeholder="Tell us about your experience with the driver..."
                                    value={comments[booking._id] || ""}
                                    onChange={(e) =>
                                        setComments(prev => ({
                                            ...prev,
                                            [booking._id]: e.target.value
                                        }))
                                    }
                                    maxLength={500}
                                    rows={4}
                                />

                                <p className="review-character-count">
                                    {(comments[booking._id] || "").length}/500
                                </p>

                                {/* SUBMIT REVIEW */}
                                <button
                                    className="premium-submit-review-btn"
                                    onClick={() =>
                                        handleSubmitReview(booking)
                                    }
                                    disabled={
                                        reviewingId === booking._id
                                    }
                                >
                                    {reviewingId === booking._id
                                        ? "Submitting Review..."
                                        : "Submit Review"}
                                </button>

                            </>

                        )}

                    </div>

                )}

                {isCancelled && (
                    <div className="booking-cancelled-note">
                        This booking is no longer active.
                    </div>
                )}

            </article>
        );
    };

    // MAIN PAGE
    return (

        <main className="premium-my-bookings-page">

            <style>{`

                .premium-my-bookings-page {
                    min-height: calc(100vh - 78px);
                    padding: 38px 24px 60px;
                    background: #0b1120;
                    color: #f1f5f9;
                }

                .premium-bookings-container {
                    width: 100%;
                    max-width: 1200px;
                    margin: 0 auto;
                }

                /* HEADER */

                .my-bookings-topbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 30px;
                    gap: 15px;
                }

                .my-bookings-back {
                    display: inline-flex;
                    align-items: center;
                    gap: 9px;
                    color: #a7b3c5;
                    text-decoration: none;
                    font-size: 12px;
                    font-weight: 600;
                    transition: color 0.2s;
                }

                .my-bookings-back:hover {
                    color: #18c58f;
                }

                .my-bookings-back span {
                    font-size: 18px;
                }

                .my-bookings-refresh {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 15px;
                    border: 1px solid #34445d;
                    border-radius: 8px;
                    background: #172238;
                    color: #a7b3c5;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .my-bookings-refresh:hover:not(:disabled) {
                    border-color: #18c58f;
                    color: #18c58f;
                }

                .my-bookings-refresh:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* PAGE TITLE */

                .my-bookings-title {
                    margin-bottom: 28px;
                }

                .my-bookings-eyebrow {
                    display: block;
                    margin-bottom: 10px;
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.8px;
                }

                .my-bookings-title h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(28px, 4vw, 36px);
                    font-weight: 800;
                    letter-spacing: -1.2px;
                }

                .my-bookings-title p {
                    margin: 10px 0 0;
                    color: #8998ad;
                    font-size: 13px;
                    line-height: 1.7;
                }

                /* SUMMARY */

                .booking-summary {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 18px;
                    padding: 19px 22px;
                    margin-bottom: 36px;
                    border: 1px solid #29374d;
                    border-radius: 10px;
                    background: #111a2d;
                }

                .booking-summary-label {
                    display: block;
                    margin-bottom: 6px;
                    color: #8998ad;
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: 1px;
                }

                .booking-summary h3 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: 23px;
                    font-weight: 800;
                }

                .booking-summary h3 span {
                    color: #18c58f;
                }

                .booking-summary-caption {
                    margin: 5px 0 0;
                    color: #718198;
                    font-size: 10px;
                }

                /* BOOKING SECTIONS */

                .booking-category-section {
                    margin-bottom: 39px;
                }

                .booking-category-heading {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 17px;
                }

                .booking-category-heading h2 {
                    margin: 0;
                    color: #e8eef7;
                    font-size: 18px;
                    font-weight: 750;
                }

                .booking-category-heading p {
                    margin: 5px 0 0;
                    color: #8190a5;
                    font-size: 11px;
                }

                .booking-category-count {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    min-width: 30px;
                    height: 28px;
                    padding: 0 9px;
                    border: 1px solid #34445d;
                    border-radius: 7px;
                    background: #172238;
                    color: #a7b3c5;
                    font-size: 11px;
                    font-weight: 750;
                }

                .booking-category-count.upcoming {
                    border-color: rgba(24, 197, 143, 0.25);
                    background: rgba(24, 197, 143, 0.08);
                    color: #18c58f;
                }

                .booking-category-count.completed {
                    border-color: rgba(96, 165, 250, 0.25);
                    background: rgba(96, 165, 250, 0.08);
                    color: #60a5fa;
                }

                .booking-category-count.cancelled {
                    border-color: rgba(248, 113, 113, 0.25);
                    background: rgba(248, 113, 113, 0.08);
                    color: #f87171;
                }

                .bookings-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    align-items: start;
                    gap: 19px;
                }

                /* BOOKING CARD */

                .premium-booking-card {
                    min-width: 0;
                    padding: 21px;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    background: #111a2d;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }

                .premium-booking-card:hover {
                    border-color: #3b536b;
                    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.13);
                }

                .premium-booking-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 19px;
                }

                .booking-eyebrow {
                    display: block;
                    margin-bottom: 6px;
                    color: #718198;
                    font-size: 8px;
                    font-weight: 800;
                    letter-spacing: 1.2px;
                }

                .premium-booking-header h3 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: 16px;
                    font-weight: 750;
                }

                /* STATUS */

                .premium-booking-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 7px;
                    flex-shrink: 0;
                    padding: 7px 10px;
                    border-radius: 20px;
                    font-size: 9px;
                    font-weight: 750;
                    text-transform: capitalize;
                }

                .booking-status-dot {
                    width: 6px;
                    height: 6px;
                    border-radius: 50%;
                    background: currentColor;
                }

                .premium-booking-status.confirmed {
                    background: rgba(24, 197, 143, 0.1);
                    color: #42d9a8;
                }

                .premium-booking-status.completed {
                    background: rgba(96, 165, 250, 0.1);
                    color: #93c5fd;
                }

                .premium-booking-status.cancelled {
                    background: rgba(248, 113, 113, 0.1);
                    color: #fca5a5;
                }

                .premium-booking-status.pending {
                    background: rgba(251, 191, 36, 0.1);
                    color: #fcd34d;
                }

                /* ROUTE */

                .premium-booking-route {
                    padding: 17px;
                    margin-bottom: 15px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #0b1120;
                }

                .booking-route-point {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                }

                .booking-route-marker {
                    width: 10px;
                    height: 10px;
                    flex-shrink: 0;
                    margin-top: 3px;
                    border-radius: 50%;
                }

                .booking-route-marker.pickup {
                    background: #18c58f;
                    box-shadow: 0 0 0 4px rgba(24, 197, 143, 0.1);
                }

                .booking-route-marker.destination {
                    background: #60a5fa;
                    box-shadow: 0 0 0 4px rgba(96, 165, 250, 0.1);
                }

                .booking-route-label {
                    display: block;
                    margin-bottom: 5px;
                    color: #718198;
                    font-size: 8px;
                    font-weight: 800;
                    letter-spacing: 1px;
                }

                .booking-route-point h3 {
                    margin: 0;
                    color: #e8eef7;
                    font-size: 12px;
                    font-weight: 650;
                    line-height: 1.6;
                    overflow-wrap: anywhere;
                }

                .booking-route-connector {
                    height: 25px;
                    padding-left: 4px;
                    margin: 2px 0;
                }

                .booking-route-connector span {
                    display: block;
                    height: 100%;
                    width: 1px;
                    border-left: 1px dashed #34445d;
                }

                /* DETAILS */

                .premium-booking-details {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 13px 12px;
                    padding: 15px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #172238;
                }

                .booking-detail-item {
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .booking-detail-item > span {
                    color: #718198;
                    font-size: 8px;
                    font-weight: 750;
                    letter-spacing: 0.7px;
                }

                .booking-detail-item strong {
                    color: #dce5f1;
                    font-size: 11px;
                    font-weight: 650;
                    line-height: 1.5;
                    overflow-wrap: anywhere;
                }

                .booking-detail-item .booking-fare {
                    color: #18c58f;
                    font-size: 13px;
                }

                .booking-driver-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    color: #60a5fa;
                    font-size: 11px;
                    font-weight: 650;
                    line-height: 1.5;
                    text-decoration: none;
                    overflow-wrap: anywhere;
                }

                .booking-driver-link:hover {
                    color: #93c5fd;
                    text-decoration: underline;
                }

                .booking-live-status {
                    text-transform: capitalize;
                }

                .ride-status-text {
                    text-transform: capitalize;
                }

                .ride-status-text.available {
                    color: #42d9a8 !important;
                }

                .ride-status-text.completed {
                    color: #93c5fd !important;
                }

                .ride-status-text.cancelled {
                    color: #fca5a5 !important;
                }

                .ride-status-text.full {
                    color: #fcd34d !important;
                }

                /* CHAT AND TRACKING */

                .booking-action-links {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 9px;
                    margin-top: 14px;
                }

                .booking-action-links a {
                    min-width: 0;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 6px;
                    padding: 11px 10px;
                    border-radius: 8px;
                    font-size: 10px;
                    font-weight: 700;
                    text-decoration: none;
                    transition: 0.2s;
                }

                .booking-chat-link {
                    border: 1px solid rgba(129, 140, 248, 0.25);
                    background: rgba(129, 140, 248, 0.08);
                    color: #a5b4fc;
                }

                .booking-chat-link:hover {
                    border-color: #818cf8;
                    background: rgba(129, 140, 248, 0.15);
                }

                .booking-tracking-link {
                    border: 1px solid rgba(24, 197, 143, 0.25);
                    background: rgba(24, 197, 143, 0.07);
                    color: #42d9a8;
                }

                .booking-tracking-link:hover {
                    border-color: #18c58f;
                    background: rgba(24, 197, 143, 0.13);
                }

                .booking-action-links a > span:first-child {
                    padding: 4px 5px;
                    border-radius: 4px;
                    background: rgba(255, 255, 255, 0.07);
                    font-size: 8px;
                }

                .booking-action-arrow {
                    font-size: 14px;
                }

                /* BOOKING DATE */

                .booking-created-date {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 10px;
                    padding-top: 14px;
                    margin-top: 15px;
                    border-top: 1px solid #29374d;
                }

                .booking-created-date span {
                    color: #718198;
                    font-size: 8px;
                    font-weight: 750;
                    letter-spacing: 0.8px;
                }

                .booking-created-date strong {
                    color: #a7b3c5;
                    font-size: 10px;
                    font-weight: 600;
                }

                /* CANCEL BUTTON */

                .premium-cancel-booking-btn {
                    width: 100%;
                    padding: 11px;
                    margin-top: 13px;
                    border: 1px solid rgba(248, 113, 113, 0.25);
                    border-radius: 8px;
                    background: rgba(248, 113, 113, 0.07);
                    color: #fca5a5;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .premium-cancel-booking-btn:hover:not(:disabled) {
                    border-color: #f87171;
                    background: rgba(248, 113, 113, 0.14);
                }

                .premium-cancel-booking-btn:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                /* REVIEW SECTION */

                .premium-review-section {
                    padding: 17px;
                    margin-top: 18px;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 10px;
                    background: rgba(24, 197, 143, 0.045);
                }

                .review-heading {
                    margin-bottom: 14px;
                }

                .review-eyebrow {
                    display: block;
                    margin-bottom: 7px;
                    color: #18c58f;
                    font-size: 8px;
                    font-weight: 800;
                    letter-spacing: 1.2px;
                }

                .review-heading h3 {
                    margin: 0 0 8px;
                    color: #e8eef7;
                    font-size: 15px;
                    font-weight: 750;
                }

                .review-heading p {
                    margin: 0;
                    color: #a7b3c5;
                    font-size: 11px;
                    line-height: 1.6;
                }

                .review-heading strong {
                    color: #f1f5f9;
                }

                /* STAR RATING */

                .premium-star-rating {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                }

                .premium-star-rating button {
                    padding: 2px;
                    border: none;
                    background: transparent;
                    color: #46556b;
                    font-size: 30px;
                    line-height: 1;
                    cursor: pointer;
                    transition: transform 0.15s, color 0.15s;
                }

                .premium-star-rating button:hover {
                    transform: scale(1.12);
                }

                .premium-star-rating button.selected {
                    color: #fbbf24;
                }

                .review-rating-caption {
                    margin: 8px 0 16px;
                    color: #8998ad;
                    font-size: 10px;
                }

                /* REVIEW TEXTAREA */

                .review-comment-label {
                    display: block;
                    margin-bottom: 8px;
                    color: #a7b3c5;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.8px;
                }

                .premium-review-textarea {
                    width: 100%;
                    min-height: 95px;
                    box-sizing: border-box;
                    padding: 12px;
                    border: 1px solid #34445d;
                    border-radius: 8px;
                    outline: none;
                    background: #0b1120;
                    color: #f1f5f9;
                    font-family: inherit;
                    font-size: 11px;
                    line-height: 1.6;
                    resize: vertical;
                    transition: border-color 0.2s;
                }

                .premium-review-textarea::placeholder {
                    color: #718198;
                }

                .premium-review-textarea:focus {
                    border-color: #18c58f;
                }

                .review-character-count {
                    margin: 6px 0 0;
                    color: #718198;
                    font-size: 9px;
                    text-align: right;
                }

                .premium-submit-review-btn {
                    width: 100%;
                    padding: 12px;
                    margin-top: 12px;
                    border: 1px solid #18c58f;
                    border-radius: 8px;
                    background: #18c58f;
                    color: #06251c;
                    font-size: 11px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .premium-submit-review-btn:hover:not(:disabled) {
                    border-color: #12a979;
                    background: #12a979;
                }

                .premium-submit-review-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* REVIEW SUCCESS */

                .review-success {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .review-success-mark {
                    width: 35px;
                    height: 35px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border-radius: 50%;
                    background: rgba(24, 197, 143, 0.13);
                    color: #18c58f;
                    font-size: 17px;
                    font-weight: 800;
                }

                .review-success h3 {
                    margin: 0 0 5px;
                    color: #42d9a8;
                    font-size: 13px;
                }

                .review-success p {
                    margin: 0;
                    color: #a7b3c5;
                    font-size: 10px;
                    line-height: 1.5;
                }

                /* OTHER STATES */

                .booking-unavailable {
                    padding: 18px;
                    border: 1px dashed #34445d;
                    border-radius: 8px;
                    color: #8998ad;
                    font-size: 12px;
                    text-align: center;
                }

                .booking-cancelled-note {
                    padding: 11px;
                    margin-top: 13px;
                    border: 1px solid rgba(248, 113, 113, 0.2);
                    border-radius: 7px;
                    background: rgba(248, 113, 113, 0.06);
                    color: #fca5a5;
                    font-size: 10px;
                    text-align: center;
                }

                .booking-category-empty {
                    padding: 25px 18px;
                    border: 1px dashed #34445d;
                    border-radius: 9px;
                    background: rgba(17, 26, 45, 0.5);
                    color: #8190a5;
                    font-size: 11px;
                    text-align: center;
                }

                /* LOADING */

                .booking-loading-state {
                    min-height: 240px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 30px;
                    border: 1px solid #29374d;
                    border-radius: 11px;
                    background: #111a2d;
                    text-align: center;
                }

                .booking-loader {
                    width: 32px;
                    height: 32px;
                    margin-bottom: 17px;
                    border: 3px solid #29374d;
                    border-top-color: #18c58f;
                    border-radius: 50%;
                    animation: bookingSpin 0.8s linear infinite;
                }

                @keyframes bookingSpin {
                    to {
                        transform: rotate(360deg);
                    }
                }

                .booking-loading-state p {
                    margin: 0;
                    color: #a7b3c5;
                    font-size: 12px;
                }

                /* ERROR */

                .booking-error {
                    padding: 15px 17px;
                    border: 1px solid rgba(248, 113, 113, 0.25);
                    border-radius: 8px;
                    background: rgba(248, 113, 113, 0.07);
                    color: #fca5a5;
                    font-size: 12px;
                    line-height: 1.6;
                }

                /* EMPTY STATE */

                .no-bookings {
                    padding: 65px 20px;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    background: #111a2d;
                    text-align: center;
                }

                .no-bookings-mark {
                    width: 55px;
                    height: 55px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 18px;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 14px;
                    background: rgba(24, 197, 143, 0.08);
                    color: #18c58f;
                    font-size: 22px;
                    font-weight: 800;
                }

                .no-bookings h3 {
                    margin: 0 0 9px;
                    color: #f1f5f9;
                    font-size: 20px;
                    font-weight: 750;
                }

                .no-bookings p {
                    max-width: 360px;
                    margin: 0 auto 22px;
                    color: #8998ad;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .no-bookings a {
                    display: inline-flex;
                    align-items: center;
                    gap: 10px;
                    padding: 12px 18px;
                    border: 1px solid #18c58f;
                    border-radius: 8px;
                    background: #18c58f;
                    color: #06251c;
                    font-size: 11px;
                    font-weight: 800;
                    text-decoration: none;
                    transition: 0.2s;
                }

                .no-bookings a:hover {
                    border-color: #12a979;
                    background: #12a979;
                    transform: translateY(-2px);
                }

                /* RESPONSIVE */

                @media (max-width: 950px) {
                    .bookings-grid {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 600px) {
                    .premium-my-bookings-page {
                        padding: 25px 14px 40px;
                    }

                    .my-bookings-topbar {
                        margin-bottom: 25px;
                    }

                    .my-bookings-title h1 {
                        font-size: 28px;
                    }

                    .my-bookings-title p {
                        font-size: 11px;
                    }

                    .booking-summary {
                        padding: 16px;
                        margin-bottom: 30px;
                    }

                    .booking-summary h3 {
                        font-size: 20px;
                    }

                    .booking-category-heading h2 {
                        font-size: 16px;
                    }

                    .premium-booking-card {
                        padding: 16px;
                    }

                    .premium-booking-details {
                        gap: 12px 8px;
                        padding: 12px;
                    }

                    .booking-detail-item strong {
                        font-size: 10px;
                    }

                    .booking-action-links {
                        gap: 7px;
                    }

                    .booking-action-links a {
                        padding: 10px 7px;
                        font-size: 9px;
                    }

                    .premium-review-section {
                        padding: 13px;
                    }
                }

                @media (max-width: 390px) {
                    .premium-my-bookings-page {
                        padding-left: 10px;
                        padding-right: 10px;
                    }

                    .premium-booking-card {
                        padding: 13px;
                    }

                    .premium-booking-details {
                        grid-template-columns: 1fr;
                    }

                    .booking-action-links {
                        grid-template-columns: 1fr;
                    }

                    .premium-booking-header h3 {
                        font-size: 14px;
                    }

                    .premium-booking-status {
                        padding: 6px 8px;
                        font-size: 8px;
                    }

                    .booking-created-date {
                        align-items: flex-start;
                        flex-direction: column;
                        gap: 6px;
                    }
                }

            `}</style>

            <div className="premium-bookings-container">

                {/* TOP BAR */}

                <div className="my-bookings-topbar">

                    <Link
                        to="/dashboard"
                        className="my-bookings-back"
                    >
                        <span>←</span>
                        Back to Dashboard
                    </Link>

                    <button
                        className="my-bookings-refresh"
                        onClick={fetchBookings}
                        disabled={loading}
                    >
                        <span>{loading ? "↻" : "⟳"}</span>
                        {loading ? "Refreshing..." : "Refresh"}
                    </button>

                </div>

                {/* PAGE HEADING */}

                <header className="my-bookings-title">

                    <span className="my-bookings-eyebrow">
                        YOUR TRAVEL ACTIVITY
                    </span>

                    <h1>My Bookings</h1>

                    <p>
                        View your reservations, manage upcoming journeys
                        and review your completed trips.
                    </p>

                </header>

                {/* SUMMARY */}

                <section className="booking-summary">

                    <div>
                        <span className="booking-summary-label">
                            BOOKING OVERVIEW
                        </span>

                        <h3>
                            <span>{bookings.length}</span> Total Bookings
                        </h3>

                        <p className="booking-summary-caption">
                            All your ride reservations in one place.
                        </p>
                    </div>

                </section>

                {/* LOADING */}

                {loading && (

                    <div className="booking-loading-state">
                        <div className="booking-loader"></div>
                        <p>Loading your bookings...</p>
                    </div>

                )}

                {/* ERROR */}

                {!loading && error && (

                    <div className="booking-error">
                        {error}
                    </div>

                )}

                {/* EMPTY STATE */}

                {!loading && !error && bookings.length === 0 && (

                    <div className="no-bookings">

                        <div className="no-bookings-mark">
                            B
                        </div>

                        <h3>No Bookings Yet</h3>

                        <p>
                            You haven't booked any rides yet.
                            Explore available journeys and find your next ride.
                        </p>

                        <Link to="/find-ride">
                            Find a Ride
                            <span>→</span>
                        </Link>

                    </div>

                )}

                {/* BOOKING CATEGORIES */}

                {!loading && !error && bookings.length > 0 && (

                    <div>

                        {/* UPCOMING RIDES */}

                        <section className="booking-category-section">

                            <div className="booking-category-heading">

                                <div>
                                    <h2>Upcoming Rides</h2>
                                    <p>Your confirmed upcoming reservations.</p>
                                </div>

                                <span className="booking-category-count upcoming">
                                    {upcomingBookings.length}
                                </span>

                            </div>

                            {upcomingBookings.length > 0 ? (

                                <div className="bookings-grid">
                                    {upcomingBookings.map(renderBookingCard)}
                                </div>

                            ) : (

                                <div className="booking-category-empty">
                                    No upcoming rides at the moment.
                                </div>

                            )}

                        </section>

                        {/* COMPLETED RIDES */}

                        <section className="booking-category-section">

                            <div className="booking-category-heading">

                                <div>
                                    <h2>Completed Rides</h2>
                                    <p>Your completed journeys and driver reviews.</p>
                                </div>

                                <span className="booking-category-count completed">
                                    {completedBookings.length}
                                </span>

                            </div>

                            {completedBookings.length > 0 ? (

                                <div className="bookings-grid">
                                    {completedBookings.map(renderBookingCard)}
                                </div>

                            ) : (

                                <div className="booking-category-empty">
                                    No completed rides yet.
                                </div>

                            )}

                        </section>

                        {/* CANCELLED RIDES */}

                        <section className="booking-category-section">

                            <div className="booking-category-heading">

                                <div>
                                    <h2>Cancelled Rides</h2>
                                    <p>Your cancelled reservations.</p>
                                </div>

                                <span className="booking-category-count cancelled">
                                    {cancelledBookings.length}
                                </span>

                            </div>

                            {cancelledBookings.length > 0 ? (

                                <div className="bookings-grid">
                                    {cancelledBookings.map(renderBookingCard)}
                                </div>

                            ) : (

                                <div className="booking-category-empty">
                                    No cancelled rides.
                                </div>

                            )}

                        </section>

                    </div>

                )}

            </div>

        </main>
    );
};

export default MyBookings;