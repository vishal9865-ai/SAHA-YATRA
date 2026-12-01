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

    return (
        <div className="my-rides-page">
            <div className="my-rides-container">

                <Link to="/dashboard" className="back-link">
                    ← Back to Dashboard
                </Link>

                <div className="my-rides-heading">
                    <h1>My Published Rides</h1>
                    <p>Manage and track the rides you have published.</p>
                </div>

                {/* Summary */}
                <div className="my-rides-summary">
                    <h3>
                        Total Published Rides: {rides.length}
                    </h3>

                    <button
                        onClick={fetchMyRides}
                        disabled={loading}
                    >
                        {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>

                {/* Loading */}
                {loading && (
                    <p className="my-rides-message">
                        Loading your rides...
                    </p>
                )}

                {/* Error */}
                {!loading && error && (
                    <p className="my-rides-error">
                        {error}
                    </p>
                )}

                {/* Empty State */}
                {!loading && !error && rides.length === 0 && (
                    <div className="no-my-rides">
                        <h3>No Published Rides</h3>
                        <p>You haven't published any rides yet.</p>

                        <Link to="/offer-ride">
                            Offer a Ride
                        </Link>
                    </div>
                )}

                {/* Rides Grid */}
                {!loading && !error && rides.length > 0 && (
                    <div className="my-rides-grid">

                        {rides.map((ride) => (

                            <div
                                className="my-ride-card"
                                key={ride._id}
                            >

                                {/* Ride Header */}
                                <div className="my-ride-header">
                                    <h3>My Ride</h3>

                                    <span
                                        className={`my-ride-status ${ride.status}`}
                                    >
                                        {ride.status}
                                    </span>
                                </div>

                                {/* Route */}
                                <div className="my-ride-route">
                                    <h3>{ride.pickup}</h3>
                                    <span>↓</span>
                                    <h3>{ride.destination}</h3>
                                </div>

                                {/* Ride Details */}
                                <div className="my-ride-details">

                                    <p>
                                        <strong>Departure:</strong>{" "}
                                        {new Date(
                                            ride.departureDate
                                        ).toLocaleString("en-IN")}
                                    </p>

                                    <p>
                                        <strong>Available Seats:</strong>{" "}
                                        {ride.availableSeats}
                                    </p>

                                    <p>
                                        <strong>Vehicle:</strong>{" "}
                                        {ride.vehicle}
                                    </p>

                                    <p>
                                        <strong>Fare Per Seat:</strong>{" "}
                                        ₹{ride.farePerSeat}
                                    </p>

                                    <p>
                                        <strong>Live Tracking:</strong>{" "}
                                        {ride.liveStatus || "inactive"}
                                    </p>

                                </div>

                                {/* Description */}
                                {ride.description && (
                                    <p className="my-ride-description">
                                        {ride.description}
                                    </p>
                                )}

                                {/* View Passengers Button */}
                                <button
                                    className="view-passengers-btn"
                                    onClick={() =>
                                        handleViewPassengers(ride._id)
                                    }
                                    disabled={
                                        passengerLoading === ride._id
                                    }
                                >
                                    {passengerLoading === ride._id
                                        ? "Loading Passengers..."
                                        : selectedRide === ride._id
                                            ? "Hide Passengers ↑"
                                            : "View Passengers 👥"}
                                </button>

                                {/* Passenger Error */}
                                {selectedRide === ride._id &&
                                    passengerError && (
                                        <p className="my-rides-error">
                                            {passengerError}
                                        </p>
                                    )}

                                {/* Passenger Details */}
                                {selectedRide === ride._id &&
                                    passengerData[ride._id] && (

                                        <div className="passengers-section">

                                            <h3>Passenger Details</h3>

                                            <div className="passenger-stats">

                                                <div>
                                                    <h4>
                                                        {passengerData[ride._id]
                                                            .statistics
                                                            .confirmedBookings}
                                                    </h4>
                                                    <p>Confirmed Bookings</p>
                                                </div>

                                                <div>
                                                    <h4>
                                                        {passengerData[ride._id]
                                                            .statistics
                                                            .totalSeatsBooked}
                                                    </h4>
                                                    <p>Seats Booked</p>
                                                </div>

                                                <div>
                                                    <h4>
                                                        ₹{passengerData[ride._id]
                                                            .statistics
                                                            .totalFare}
                                                    </h4>
                                                    <p>Total Fare</p>
                                                </div>

                                            </div>

                                            {passengerData[ride._id]
                                                .bookings.length === 0 ? (

                                                <div className="no-passengers">
                                                    <p>
                                                        No passengers have
                                                        booked this ride yet.
                                                    </p>
                                                </div>

                                            ) : (

                                                <div className="passenger-list">

                                                    {passengerData[ride._id]
                                                        .bookings.map(
                                                            (booking) => (

                                                                <div
                                                                    className="passenger-card"
                                                                    key={booking._id}
                                                                >

                                                                    <div className="passenger-header">

                                                                        <h4>
                                                                            {booking.passenger
                                                                                ?.fullName ||
                                                                                "Passenger unavailable"}
                                                                        </h4>

                                                                        <span
                                                                            className={`booking-status ${booking.status}`}
                                                                        >
                                                                            {booking.status}
                                                                        </span>

                                                                    </div>

                                                                    <p>
                                                                        <strong>Email:</strong>{" "}
                                                                        {booking.passenger
                                                                            ?.email || "N/A"}
                                                                    </p>

                                                                    <p>
                                                                        <strong>Phone:</strong>{" "}
                                                                        {booking.passenger
                                                                            ?.phone || "N/A"}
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
                                                                        <strong>Booking Date:</strong>{" "}
                                                                        {new Date(
                                                                            booking.createdAt
                                                                        ).toLocaleDateString(
                                                                            "en-IN"
                                                                        )}
                                                                    </p>

                                                                </div>

                                                            ))}

                                                </div>

                                            )}

                                        </div>
                                    )}

                                {/* CHAT AND LIVE TRACKING BUTTONS */}
                                {(ride.status === "available" ||
                                    ride.status === "full") && (

                                    <div style={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        gap: "10px",
                                        marginTop: "15px",
                                        marginBottom: "15px"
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
                                                fontSize: "14px",
                                                textAlign: "center"
                                            }}
                                        >
                                            💬 Open Ride Chat
                                        </Link>

                                        <Link
                                            to={`/live-tracking/${ride._id}`}
                                            style={{
                                                flex: "1",
                                                display: "inline-block",
                                                backgroundColor: "#16a34a",
                                                color: "#ffffff",
                                                padding: "12px 15px",
                                                borderRadius: "8px",
                                                textDecoration: "none",
                                                fontWeight: "600",
                                                fontSize: "14px",
                                                textAlign: "center"
                                            }}
                                        >
                                            📍 Open Live Tracking
                                        </Link>

                                    </div>
                                )}

                                {/* COMPLETE RIDE BUTTON */}
                                {(ride.status === "available" ||
                                    ride.status === "full") &&
                                    new Date(ride.departureDate) <= new Date() && (

                                    <button
                                        onClick={() =>
                                            handleCompleteRide(ride._id)
                                        }
                                        disabled={
                                            completingRide === ride._id
                                        }
                                        style={{
                                            backgroundColor: "#2563eb",
                                            color: "#ffffff",
                                            padding: "12px 20px",
                                            border: "none",
                                            borderRadius: "8px",
                                            cursor: "pointer",
                                            fontWeight: "600",
                                            marginTop: "10px",
                                            width: "100%"
                                        }}
                                    >
                                        {completingRide === ride._id
                                            ? "Completing..."
                                            : "✓ Complete Ride"}
                                    </button>
                                )}

                                {/* CANCEL RIDE BUTTON */}
                                {(ride.status === "available" ||
                                    ride.status === "full") &&
                                    new Date(ride.departureDate) > new Date() && (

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
                                            ? "Cancelling..."
                                            : "Cancel Ride"}
                                    </button>
                                )}

                            </div>

                        ))}

                    </div>
                )}

            </div>
        </div>
    );
};

export default MyRides;