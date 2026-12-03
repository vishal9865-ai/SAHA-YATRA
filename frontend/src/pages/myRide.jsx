import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import "./myRides.css";

const MyRides = () => {
    const [rides, setRides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [cancellingRide, setCancellingRide] = useState("");
    const [completingRide, setCompletingRide] = useState("");

    const [selectedRide, setSelectedRide] = useState("");
    const [passengerData, setPassengerData] = useState({});
    const [passengerLoading, setPassengerLoading] = useState("");
    const [passengerError, setPassengerError] = useState("");

    const token = localStorage.getItem("token");

    // FETCH MY PUBLISHED RIDES
    const fetchMyRides = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/rides/my-rides", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setRides(response.data.rides || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch your rides."
            );
        } finally {
            setLoading(false);
        }
    };

    // CANCEL A PUBLISHED RIDE
    const handleCancelRide = async (rideId) => {
        const confirmCancel = window.confirm(
            "Are you sure you want to cancel this ride? All confirmed bookings will also be cancelled."
        );

        if (!confirmCancel) return;

        try {
            setCancellingRide(rideId);

            const response = await API.patch(
                `/rides/cancel/${rideId}`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(response.data.message);

            setSelectedRide("");
            await fetchMyRides();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to cancel ride."
            );
        } finally {
            setCancellingRide("");
        }
    };

    // COMPLETE A PUBLISHED RIDE
    const handleCompleteRide = async (rideId) => {
        const confirmComplete = window.confirm(
            "Are you sure you want to complete this ride? All confirmed bookings will also be marked completed."
        );

        if (!confirmComplete) return;

        try {
            setCompletingRide(rideId);

            const response = await API.patch(
                `/rides/complete/${rideId}`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(response.data.message);

            setSelectedRide("");
            await fetchMyRides();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to complete ride."
            );
        } finally {
            setCompletingRide("");
        }
    };

    // FETCH PASSENGERS FOR A RIDE
    const handleViewPassengers = async (rideId) => {
        if (selectedRide === rideId) {
            setSelectedRide("");
            return;
        }

        setSelectedRide(rideId);
        setPassengerError("");

        if (passengerData[rideId]) {
            return;
        }

        try {
            setPassengerLoading(rideId);

            const response = await API.get(
                `/bookings/ride-passengers/${rideId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setPassengerData(prev => ({
                ...prev,
                [rideId]: response.data
            }));

        } catch (err) {
            setPassengerError(
                err.response?.data?.message ||
                "Unable to fetch passenger details."
            );
        } finally {
            setPassengerLoading("");
        }
    };

    useEffect(() => {
        fetchMyRides();
    }, []);

    // SUMMARY COUNTS
    const availableRides = rides.filter(
        ride => ride.status === "available"
    ).length;

    const completedRides = rides.filter(
        ride => ride.status === "completed"
    ).length;

    const cancelledRides = rides.filter(
        ride => ride.status === "cancelled"
    ).length;

    const formatDeparture = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const formatCurrency = (amount) => {
        return Number(amount || 0).toLocaleString("en-IN");
    };

    const getStatusLabel = (status) => {
        if (!status) return "Unknown";

        return status.charAt(0).toUpperCase() + status.slice(1);
    };

    return (
        <main className="my-rides-page">
            <div className="my-rides-container">

                {/* PAGE HEADER */}
                <header className="my-rides-page-header">

                    <div className="my-rides-header-top">
                        <Link to="/dashboard" className="my-rides-back-link">
                            <span>←</span>
                            Back to Dashboard
                        </Link>

                        <button
                            className="my-rides-refresh-btn"
                            onClick={fetchMyRides}
                            disabled={loading}
                        >
                            <span className={loading ? "refresh-spinning" : ""}>
                                ↻
                            </span>
                            {loading ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>

                    <div className="my-rides-title-section">
                        <div>
                            <span className="my-rides-eyebrow">
                                RIDE MANAGEMENT
                            </span>

                            <h1>My Published Rides</h1>

                            <p>
                                Manage your journeys, monitor passengers,
                                and keep track of your published rides.
                            </p>
                        </div>

                        <Link
                            to="/offer-ride"
                            className="my-rides-create-btn"
                        >
                            <span>+</span>
                            Publish a Ride
                        </Link>
                    </div>

                </header>

                {/* SUMMARY CARDS */}
                <section className="my-rides-summary">

                    <div className="my-rides-summary-card">
                        <div className="summary-card-top">
                            <span className="summary-card-label">
                                Total Rides
                            </span>
                            <span className="summary-card-icon total-icon">
                                R
                            </span>
                        </div>

                        <h2>{rides.length}</h2>
                        <p>All published journeys</p>
                    </div>

                    <div className="my-rides-summary-card">
                        <div className="summary-card-top">
                            <span className="summary-card-label">
                                Available
                            </span>
                            <span className="summary-card-icon available-icon">
                                A
                            </span>
                        </div>

                        <h2>{availableRides}</h2>
                        <p>Currently accepting bookings</p>
                    </div>

                    <div className="my-rides-summary-card">
                        <div className="summary-card-top">
                            <span className="summary-card-label">
                                Completed
                            </span>
                            <span className="summary-card-icon completed-icon">
                                ✓
                            </span>
                        </div>

                        <h2>{completedRides}</h2>
                        <p>Successfully completed rides</p>
                    </div>

                    <div className="my-rides-summary-card">
                        <div className="summary-card-top">
                            <span className="summary-card-label">
                                Cancelled
                            </span>
                            <span className="summary-card-icon cancelled-icon">
                                ×
                            </span>
                        </div>

                        <h2>{cancelledRides}</h2>
                        <p>Cancelled journeys</p>
                    </div>

                </section>

                {/* SECTION HEADING */}
                <div className="my-rides-section-heading">
                    <div>
                        <h2>Your journeys</h2>
                        <p>
                            {rides.length} published ride
                            {rides.length !== 1 ? "s" : ""}
                        </p>
                    </div>
                </div>

                {/* LOADING */}
                {loading && (
                    <div className="my-rides-state">
                        <div className="my-rides-loader"></div>
                        <h3>Loading your rides</h3>
                        <p>Getting your published journeys ready.</p>
                    </div>
                )}

                {/* ERROR */}
                {!loading && error && (
                    <div className="my-rides-error-state">
                        <h3>Unable to load rides</h3>
                        <p>{error}</p>

                        <button onClick={fetchMyRides}>
                            Try Again
                        </button>
                    </div>
                )}

                {/* EMPTY STATE */}
                {!loading && !error && rides.length === 0 && (
                    <div className="no-my-rides">
                        <div className="no-my-rides-icon">R</div>

                        <h3>No published rides yet</h3>

                        <p>
                            Your published journeys will appear here.
                            Start by offering your first ride.
                        </p>

                        <Link to="/offer-ride">
                            Publish Your First Ride
                            <span>→</span>
                        </Link>
                    </div>
                )}

                {/* RIDES */}
                {!loading && !error && rides.length > 0 && (
                    <div className="my-rides-grid">

                        {rides.map((ride) => {

                            const passengerInfo = passengerData[ride._id];
                            const bookings = passengerInfo?.bookings || [];
                            const statistics = passengerInfo?.statistics || {};

                            const isActive =
                                ride.status === "available" ||
                                ride.status === "full";

                            const isPastDeparture =
                                new Date(ride.departureDate) <= new Date();

                            return (
                                <article
                                    className="my-ride-card"
                                    key={ride._id}
                                >

                                    {/* CARD HEADER */}
                                    <div className="my-ride-header">
                                        <div>
                                            <span className="my-ride-card-label">
                                                PUBLISHED JOURNEY
                                            </span>

                                            <h3>Ride details</h3>
                                        </div>

                                        <span
                                            className={`my-ride-status ${ride.status}`}
                                        >
                                            <span className="status-dot"></span>
                                            {getStatusLabel(ride.status)}
                                        </span>
                                    </div>

                                    {/* ROUTE */}
                                    <div className="my-ride-route">

                                        <div className="route-point">
                                            <span className="route-marker pickup-marker"></span>

                                            <div>
                                                <span className="route-label">
                                                    PICKUP
                                                </span>

                                                <h3>{ride.pickup}</h3>
                                            </div>
                                        </div>

                                        <div className="route-connector">
                                            <span></span>
                                        </div>

                                        <div className="route-point">
                                            <span className="route-marker destination-marker"></span>

                                            <div>
                                                <span className="route-label">
                                                    DESTINATION
                                                </span>

                                                <h3>{ride.destination}</h3>
                                            </div>
                                        </div>

                                    </div>

                                    {/* DEPARTURE */}
                                    <div className="my-ride-departure">
                                        <span className="ride-detail-label">
                                            DEPARTURE
                                        </span>

                                        <strong>
                                            {formatDeparture(ride.departureDate)}
                                        </strong>
                                    </div>

                                    {/* RIDE DETAILS */}
                                    <div className="my-ride-details">

                                        <div className="ride-detail-item">
                                            <span className="ride-detail-label">
                                                Available seats
                                            </span>

                                            <strong>
                                                {ride.availableSeats}
                                            </strong>
                                        </div>

                                        <div className="ride-detail-item">
                                            <span className="ride-detail-label">
                                                Vehicle
                                            </span>

                                            <strong>
                                                {ride.vehicle || "Not specified"}
                                            </strong>
                                        </div>

                                        <div className="ride-detail-item">
                                            <span className="ride-detail-label">
                                                Fare per seat
                                            </span>

                                            <strong className="ride-fare">
                                                ₹{formatCurrency(ride.farePerSeat)}
                                            </strong>
                                        </div>

                                        <div className="ride-detail-item">
                                            <span className="ride-detail-label">
                                                Live tracking
                                            </span>

                                            <strong
                                                className={`live-status-text ${
                                                    ride.liveStatus === "live"
                                                        ? "tracking-active"
                                                        : ""
                                                }`}
                                            >
                                                {getStatusLabel(
                                                    ride.liveStatus || "inactive"
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                    {/* DESCRIPTION */}
                                    {ride.description && (
                                        <div className="my-ride-description">
                                            <span className="ride-detail-label">
                                                DESCRIPTION
                                            </span>

                                            <p>{ride.description}</p>
                                        </div>
                                    )}

                                    {/* PASSENGER BUTTON */}
                                    <button
                                        className="view-passengers-btn"
                                        onClick={() =>
                                            handleViewPassengers(ride._id)
                                        }
                                        disabled={
                                            passengerLoading === ride._id
                                        }
                                    >
                                        <span>
                                            {passengerLoading === ride._id
                                                ? "Loading passengers..."
                                                : selectedRide === ride._id
                                                    ? "Hide passenger details"
                                                    : "View passengers"}
                                        </span>

                                        <span>
                                            {selectedRide === ride._id ? "↑" : "↓"}
                                        </span>
                                    </button>

                                    {/* PASSENGER ERROR */}
                                    {selectedRide === ride._id &&
                                        passengerError && (
                                            <div className="passenger-error">
                                                {passengerError}
                                            </div>
                                        )}

                                    {/* PASSENGER DETAILS */}
                                    {selectedRide === ride._id &&
                                        passengerInfo && (

                                            <section className="passengers-section">

                                                <div className="passengers-section-heading">
                                                    <div>
                                                        <span className="my-rides-eyebrow">
                                                            BOOKING OVERVIEW
                                                        </span>

                                                        <h3>Passenger details</h3>
                                                    </div>

                                                    <span className="passenger-count">
                                                        {bookings.length} booking
                                                        {bookings.length !== 1 ? "s" : ""}
                                                    </span>
                                                </div>

                                                {/* PASSENGER STATISTICS */}
                                                <div className="passenger-stats">

                                                    <div>
                                                        <span>Confirmed bookings</span>
                                                        <h4>
                                                            {statistics.confirmedBookings ?? 0}
                                                        </h4>
                                                    </div>

                                                    <div>
                                                        <span>Seats booked</span>
                                                        <h4>
                                                            {statistics.totalSeatsBooked ?? 0}
                                                        </h4>
                                                    </div>

                                                    <div>
                                                        <span>Total fare</span>
                                                        <h4>
                                                            ₹{formatCurrency(
                                                                statistics.totalFare
                                                            )}
                                                        </h4>
                                                    </div>

                                                </div>

                                                {/* NO PASSENGERS */}
                                                {bookings.length === 0 ? (
                                                    <div className="no-passengers">
                                                        <h4>No passengers yet</h4>

                                                        <p>
                                                            Passenger booking
                                                            information will appear
                                                            here when someone books
                                                            this ride.
                                                        </p>
                                                    </div>
                                                ) : (

                                                    <div className="passenger-list">

                                                        {bookings.map((booking) => (

                                                            <div
                                                                className="passenger-card"
                                                                key={booking._id}
                                                            >

                                                                <div className="passenger-header">

                                                                    <div>
                                                                        <span className="passenger-card-label">
                                                                            PASSENGER
                                                                        </span>

                                                                        <h4>
                                                                            {booking.passenger
                                                                                ?.fullName ||
                                                                                "Passenger unavailable"}
                                                                        </h4>
                                                                    </div>

                                                                    <span
                                                                        className={`booking-status ${booking.status}`}
                                                                    >
                                                                        {getStatusLabel(
                                                                            booking.status
                                                                        )}
                                                                    </span>

                                                                </div>

                                                                <div className="passenger-details-grid">

                                                                    <div>
                                                                        <span>Email</span>
                                                                        <strong>
                                                                            {booking.passenger
                                                                                ?.email || "N/A"}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Phone</span>
                                                                        <strong>
                                                                            {booking.passenger
                                                                                ?.phone || "N/A"}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Seats booked</span>
                                                                        <strong>
                                                                            {booking.seatsBooked}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Total fare</span>
                                                                        <strong>
                                                                            ₹{formatCurrency(
                                                                                booking.totalFare
                                                                            )}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <span>Booking date</span>
                                                                        <strong>
                                                                            {booking.createdAt
                                                                                ? new Date(
                                                                                    booking.createdAt
                                                                                ).toLocaleDateString(
                                                                                    "en-IN"
                                                                                )
                                                                                : "N/A"}
                                                                        </strong>
                                                                    </div>

                                                                </div>

                                                            </div>

                                                        ))}

                                                    </div>

                                                )}

                                            </section>
                                        )}

                                    {/* CHAT AND LIVE TRACKING */}
                                    {isActive && (
                                        <div className="my-ride-navigation-actions">

                                            <Link
                                                to={`/chat/${ride._id}`}
                                                className="ride-chat-action"
                                            >
                                                <span>Chat</span>
                                                Open Ride Chat
                                                <span className="action-arrow">→</span>
                                            </Link>

                                            <Link
                                                to={`/live-tracking/${ride._id}`}
                                                className="ride-tracking-action"
                                            >
                                                <span>Live</span>
                                                Live Tracking
                                                <span className="action-arrow">→</span>
                                            </Link>

                                        </div>
                                    )}

                                    {/* COMPLETE RIDE */}
                                    {isActive && isPastDeparture && (
                                        <button
                                            className="complete-ride-btn"
                                            onClick={() =>
                                                handleCompleteRide(ride._id)
                                            }
                                            disabled={
                                                completingRide === ride._id
                                            }
                                        >
                                            {completingRide === ride._id
                                                ? "Completing ride..."
                                                : "✓ Complete Ride"}
                                        </button>
                                    )}

                                    {/* CANCEL RIDE */}
                                    {isActive && !isPastDeparture && (
                                        <button
                                            className="cancel-ride-btn"
                                            onClick={() =>
                                                handleCancelRide(ride._id)
                                            }
                                            disabled={
                                                cancellingRide === ride._id
                                            }
                                        >
                                            {cancellingRide === ride._id
                                                ? "Cancelling ride..."
                                                : "Cancel Ride"}
                                        </button>
                                    )}

                                </article>
                            );
                        })}

                    </div>
                )}

            </div>
        </main>
    );
};

export default MyRides;