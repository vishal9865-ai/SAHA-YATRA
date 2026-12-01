import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

// Load Razorpay Checkout script
const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");

        script.src = "https://checkout.razorpay.com/v1/checkout.js";

        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);

        document.body.appendChild(script);
    });
};

// Convert an address into GPS coordinates
const getCoordinates = async (address) => {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(address)}`;

    const response = await fetch(url, {
        headers: {
            Accept: "application/json"
        }
    });

    if (!response.ok) {
        throw new Error("Unable to find the location. Please try again.");
    }

    const results = await response.json();

    if (!results.length) {
        throw new Error(`Location not found: ${address}`);
    }

    return {
        latitude: Number(results[0].lat),
        longitude: Number(results[0].lon)
    };
};

const FindRide = () => {
    const [rides, setRides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [bookingRideId, setBookingRideId] = useState(null);

    const [driverRatings, setDriverRatings] = useState({});
    const [expandedReviews, setExpandedReviews] = useState({});

    const [search, setSearch] = useState({
        pickup: "",
        destination: "",
        departureTime: ""
    });

    const [matchingSearchActive, setMatchingSearchActive] = useState(false);

    // Passenger GPS coordinates
    const [searchCoordinates, setSearchCoordinates] = useState({
        pickup: null,
        destination: null
    });

    const [searchingLocations, setSearchingLocations] = useState(false);
    const [locationMessage, setLocationMessage] = useState("");

    // FETCH RIDES AND DRIVER RATINGS

    const fetchRides = async () => {
        try {
            setLoading(true);
            setError("");
            setMatchingSearchActive(false);

            const response = await API.get("/rides");
            const fetchedRides = response.data.rides || [];

            setRides(fetchedRides);

            const driverIds = [
                ...new Set(
                    fetchedRides
                        .map((ride) =>
                            typeof ride.driver === "object"
                                ? ride.driver?._id
                                : ride.driver
                        )
                        .filter(Boolean)
                )
            ];

            const ratingsResults = await Promise.all(
                driverIds.map(async (driverId) => {
                    try {
                        const ratingResponse = await API.get(`/reviews/driver/${driverId}`);

                        return {
                            driverId,
                            data: ratingResponse.data
                        };
                    } catch (err) {
                        console.error(
                            `Unable to fetch ratings for driver ${driverId}`,
                            err
                        );

                        return {
                            driverId,
                            data: {
                                averageRating: 0,
                                totalReviews: 0,
                                reviews: []
                            }
                        };
                    }
                })
            );

            const ratingsMap = {};

            ratingsResults.forEach((result) => {
                ratingsMap[result.driverId] = result.data;
            });

            setDriverRatings(ratingsMap);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch rides. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRides();
    }, []);

    // FIND AND MATCH RIDES USING HGTC-RM

    const handleSearchLocations = async () => {
        const pickup = search.pickup.trim();
        const destination = search.destination.trim();

        if (!pickup || !destination) {
            setLocationMessage("");
            alert("Please enter both pickup and destination locations.");
            return;
        }

        if (!search.departureTime) {
            alert("Please select your expected departure date and time.");
            return;
        }

        const passengerDepartureTime = new Date(search.departureTime);

        if (
            Number.isNaN(passengerDepartureTime.getTime()) ||
            passengerDepartureTime <= new Date()
        ) {
            alert("Please select a future departure date and time.");
            return;
        }

        try {
            setSearchingLocations(true);
            setLoading(true);
            setError("");
            setMatchingSearchActive(false);
            setLocationMessage("Finding pickup location...");

            const pickupCoordinates = await getCoordinates(pickup);

            setLocationMessage("Finding destination location...");

            // Wait before the second request to respect public Nominatim usage limits
            await new Promise((resolve) => setTimeout(resolve, 1100));

            const destinationCoordinates = await getCoordinates(destination);

            setSearchCoordinates({
                pickup: pickupCoordinates,
                destination: destinationCoordinates
            });

            setLocationMessage(
                "Locations found. Checking nearby rides and route compatibility..."
            );

            // Send passenger details to the HGTC-RM backend
            const matchResponse = await API.post("/rides/match", {
                pickupLatitude: pickupCoordinates.latitude,
                pickupLongitude: pickupCoordinates.longitude,
                destinationLatitude: destinationCoordinates.latitude,
                destinationLongitude: destinationCoordinates.longitude,
                departureTime: passengerDepartureTime.toISOString()
            });

            const matchedRides = matchResponse.data.matches || [];

            setRides(matchedRides);
            setMatchingSearchActive(true);

            // Fetch ratings for matched drivers
            const driverIds = [
                ...new Set(
                    matchedRides
                        .map((ride) =>
                            typeof ride.driver === "object"
                                ? ride.driver?._id
                                : ride.driver
                        )
                        .filter(Boolean)
                )
            ];

            const ratingsResults = await Promise.all(
                driverIds.map(async (driverId) => {
                    try {
                        const ratingResponse = await API.get(`/reviews/driver/${driverId}`);

                        return {
                            driverId,
                            data: ratingResponse.data
                        };
                    } catch (ratingError) {
                        console.error(
                            `Unable to fetch ratings for driver ${driverId}`,
                            ratingError
                        );

                        return {
                            driverId,
                            data: {
                                averageRating: 0,
                                totalReviews: 0,
                                reviews: []
                            }
                        };
                    }
                })
            );

            const ratingsMap = {};

            ratingsResults.forEach((result) => {
                ratingsMap[result.driverId] = result.data;
            });

            setDriverRatings(ratingsMap);

            setLocationMessage(
                matchedRides.length
                    ? `${matchedRides.length} compatible ride(s) found and ranked.`
                    : "No compatible rides found. Try another time or location."
            );

        } catch (err) {
            console.error("HGTC-RM Search Error:", err);

            setSearchCoordinates({
                pickup: null,
                destination: null
            });

            setLocationMessage("");

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to search for matching rides. Please try again."
            );

        } finally {
            setSearchingLocations(false);
            setLoading(false);
        }
    };

    // VERIFY PAYMENT WITH BACKEND

    const verifyPayment = async (paymentResponse, bookingId) => {
        try {
            const response = await API.post(
                "/bookings/verify-payment",
                {
                    bookingId,
                    razorpay_order_id: paymentResponse.razorpay_order_id,
                    razorpay_payment_id: paymentResponse.razorpay_payment_id,
                    razorpay_signature: paymentResponse.razorpay_signature
                }
            );

            alert(
                response.data.message ||
                "Payment successful! Your ride is confirmed."
            );

            await fetchRides();

        } catch (err) {
            console.error("Payment Verification Error:", err);

            alert(
                err.response?.data?.message ||
                "Payment verification failed. Please contact support if money was deducted."
            );

            await fetchRides();
        } finally {
            setBookingRideId(null);
        }
    };

    // HANDLE FAILED OR DISMISSED PAYMENT

    const handlePaymentFailure = async (bookingId) => {
        try {
            if (!bookingId) return;

            const response = await API.post(
                "/bookings/payment-failed",
                { bookingId }
            );

            console.log(
                "Payment failure handling:",
                response.data.message
            );

            await fetchRides();

        } catch (err) {
            console.error(
                "Unable to handle failed payment:",
                err.response?.data?.message || err.message
            );

            alert(
                err.response?.data?.message ||
                "We could not update your booking status. Please check My Bookings."
            );

        } finally {
            setBookingRideId(null);
        }
    };

    // BOOK A RIDE AND OPEN RAZORPAY CHECKOUT

    const handleBookRide = async (ride) => {
        if (bookingRideId) return;

        try {
            const seats = window.prompt(
                `Available seats: ${ride.availableSeats}\nEnter the number of seats you want to book:`
            );

            if (seats === null) return;

            if (seats.trim() === "") {
                alert("Please enter the number of seats.");
                return;
            }

            const seatsBooked = Number(seats);

            if (
                !Number.isInteger(seatsBooked) ||
                seatsBooked < 1 ||
                seatsBooked > ride.availableSeats
            ) {
                alert(
                    `Please enter a valid number between 1 and ${ride.availableSeats}.`
                );
                return;
            }

            const token = localStorage.getItem("token");

            if (!token) {
                alert("Please login to book a ride.");
                return;
            }

            setBookingRideId(ride._id);

            // Load Razorpay Checkout
            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                alert(
                    "Unable to load Razorpay. Please check your internet connection."
                );

                setBookingRideId(null);
                return;
            }

            // Create booking and Razorpay order
            const response = await API.post(
                "/bookings/book",
                {
                    rideId: ride._id,
                    seatsBooked
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const {
                bookingId,
                order,
                keyId,
                totalFare
            } = response.data;

            if (!bookingId || !order?.id || !keyId) {
                throw new Error(
                    "Payment order details are incomplete."
                );
            }

            // Refresh rides after seats are reserved
            await fetchRides();

            const options = {
                key: keyId,
                amount: order.amount,
                currency: order.currency,
                name: "SAHA YATRA",
                description: "Campus Ride Booking",
                order_id: order.id,

                handler: async function (paymentResponse) {
                    await verifyPayment(
                        paymentResponse,
                        bookingId
                    );
                },

                prefill: {},

                theme: {
                    color: "#2563eb"
                },

                modal: {
                    ondismiss: async function () {
                        await handlePaymentFailure(bookingId);

                        alert(
                            "Payment window closed. Your payment status will be checked and your booking updated accordingly."
                        );
                    }
                }
            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", async function (paymentResponse) {
                console.error(
                    "Razorpay Payment Failed:",
                    paymentResponse.error
                );

                await handlePaymentFailure(bookingId);

                alert(
                    paymentResponse.error?.description ||
                    "Payment failed. Please try again."
                );
            });

            alert(`Total amount to pay: ₹${totalFare}`);

            razorpay.open();

        } catch (err) {
            console.error("Booking Error:", err);

            alert(
                err.response?.data?.message ||
                err.message ||
                "Unable to start payment. Please try again."
            );

            setBookingRideId(null);
            await fetchRides();
        }
    };

    // TOGGLE DRIVER REVIEWS

    const toggleReviews = (driverId) => {
        setExpandedReviews((previous) => ({
            ...previous,
            [driverId]: !previous[driverId]
        }));
    };

    // SEARCH RIDES

    const filteredRides = matchingSearchActive
        ? rides
        : rides.filter((ride) => {
            const pickupMatch = (ride.pickup || "")
                .toLowerCase()
                .includes(search.pickup.toLowerCase());

            const destinationMatch = (ride.destination || "")
                .toLowerCase()
                .includes(search.destination.toLowerCase());

            return pickupMatch && destinationMatch;
        });

    // UI

    return (
        <div className="find-ride-page">

            <div className="find-ride-container">

                <Link to="/dashboard" className="back-link">
                    ← Back to Dashboard
                </Link>

                <div className="find-ride-heading">

                    <h1>Find Your Ride</h1>

                    <p>
                        Discover available rides and travel
                        together with your campus community.
                    </p>

                </div>

                {/* SEARCH SECTION */}

                <div className="ride-search">

                    <input
                        type="text"
                        placeholder="Enter pickup location"
                        value={search.pickup}
                        onChange={(e) => {
                            setSearch({
                                ...search,
                                pickup: e.target.value
                            });

                            setSearchCoordinates({
                                pickup: null,
                                destination: null
                            });

                            setLocationMessage("");
                        }}
                    />

                    <input
                        type="text"
                        placeholder="Enter destination"
                        value={search.destination}
                        onChange={(e) => {
                            setSearch({
                                ...search,
                                destination: e.target.value
                            });

                            setSearchCoordinates({
                                pickup: null,
                                destination: null
                            });

                            setLocationMessage("");
                        }}
                    />

                    <input
                        type="datetime-local"
                        aria-label="Departure date and time"
                        value={search.departureTime}
                        min={(() => {
                            const now = new Date();

                            return new Date(
                                now.getTime() - now.getTimezoneOffset() * 60000
                            )
                                .toISOString()
                                .slice(0, 16);
                        })()}
                        onChange={(e) => {
                            setSearch({
                                ...search,
                                departureTime: e.target.value
                            });
                        }}
                    />

                    <button
                        onClick={handleSearchLocations}
                        disabled={loading || searchingLocations}
                    >
                        {searchingLocations
                            ? "Finding Locations..."
                            : "Find Rides"}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setMatchingSearchActive(false);

                            setSearchCoordinates({
                                pickup: null,
                                destination: null
                            });

                            setLocationMessage("");
                            fetchRides();
                        }}
                        disabled={loading || searchingLocations}
                    >
                        Show All Rides
                    </button>

                </div>

                {/* LOCATION SEARCH STATUS */}

                {locationMessage && (
                    <p className="ride-message">
                        {locationMessage}
                    </p>
                )}

                {/* LOADING */}

                {loading && (
                    <p className="ride-message">
                        Loading available rides...
                    </p>
                )}

                {/* ERROR */}

                {!loading && error && (
                    <p className="ride-error">
                        {error}
                    </p>
                )}

                {/* RIDE CARDS */}

                {!loading && !error && (

                    <div className="rides-grid">

                        {filteredRides.length > 0 ? (

                            filteredRides.map((ride) => {

                                const driverId =
                                    typeof ride.driver === "object"
                                        ? ride.driver?._id
                                        : ride.driver;

                                const ratingData =
                                    driverRatings[driverId] || {};

                                const averageRating =
                                    Number(ratingData.averageRating || 0);

                                const totalReviews =
                                    ratingData.totalReviews || 0;

                                const reviews =
                                    ratingData.reviews || [];

                                return (

                                    <div
                                        className="ride-card"
                                        key={ride._id}
                                    >

                                        <div className="ride-card-header">

                                            <span>
                                                {matchingSearchActive
                                                    ? "HGTC-RM Recommended Ride"
                                                    : "Available Ride"}
                                            </span>

                                            <span className="ride-price">
                                                ₹{ride.farePerSeat}/seat
                                            </span>

                                        </div>

                                        {/* ROUTE */}

                                        <div className="ride-location">

                                            <h3>{ride.pickup}</h3>

                                            <span>↓</span>

                                            <h3>{ride.destination}</h3>

                                        </div>

                                        {/* RIDE DETAILS */}

                                        <div className="ride-details">

                                            <p>
                                                <strong>Date & Time:</strong>{" "}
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
                                                        {ride.driver?.fullName || "View Driver Profile"}
                                                    </Link>
                                                ) : (
                                                    ride.driver?.fullName || "Unknown"
                                                )}
                                            </p>

                                            <p>
                                                <strong>Role:</strong>{" "}
                                                {ride.driver?.role || "N/A"}
                                            </p>

                                        </div>

                                        {/* HGTC-RM MATCH SCORE */}

                                        {matchingSearchActive && (
                                            <div
                                                className="matching-score"
                                                style={{
                                                    marginTop: "12px",
                                                    padding: "10px",
                                                    borderRadius: "8px",
                                                    backgroundColor: "#eff6ff",
                                                    border: "1px solid #bfdbfe"
                                                }}
                                            >
                                                <strong>
                                                    HGTC-RM Match Score:{" "}
                                                    {Number(
                                                        ride.matchScore || 0
                                                    ).toFixed(1)}%
                                                </strong>

                                                {ride.factorScores && (
                                                    <p
                                                        style={{
                                                            margin: "6px 0 0",
                                                            fontSize: "13px",
                                                            color: "#475569"
                                                        }}
                                                    >
                                                        Pickup: {Number(ride.factorScores.pickup || 0).toFixed(0)}% ·
                                                        Route: {Number(ride.factorScores.road || 0).toFixed(0)}% ·
                                                        Time: {Number(ride.factorScores.time || 0).toFixed(0)}% ·
                                                        Seats: {Number(ride.factorScores.seats || 0).toFixed(0)}% ·
                                                        Detour: {Number(ride.factorScores.detour || 0).toFixed(0)}%
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        {/* DRIVER RATING */}

                                        <div
                                            className="driver-rating-section"
                                            style={{
                                                marginTop: "15px",
                                                padding: "14px",
                                                backgroundColor: "#f8fafc",
                                                borderRadius: "10px",
                                                border: "1px solid #e2e8f0"
                                            }}
                                        >

                                            <h4 style={{ marginBottom: "8px" }}>
                                                ⭐ Driver Rating
                                            </h4>

                                            {totalReviews > 0 ? (

                                                <>
                                                    <p style={{
                                                        margin: "0 0 10px",
                                                        fontWeight: "600"
                                                    }}>
                                                        ⭐ {averageRating.toFixed(1)} / 5

                                                        <span style={{
                                                            marginLeft: "8px",
                                                            color: "#64748b",
                                                            fontWeight: "normal"
                                                        }}>
                                                            ({totalReviews} {totalReviews === 1 ? "Review" : "Reviews"})
                                                        </span>
                                                    </p>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            toggleReviews(driverId)
                                                        }
                                                        style={{
                                                            padding: "8px 12px",
                                                            border: "none",
                                                            borderRadius: "6px",
                                                            backgroundColor: "#e2e8f0",
                                                            cursor: "pointer",
                                                            fontWeight: "600"
                                                        }}
                                                    >
                                                        {expandedReviews[driverId]
                                                            ? "Hide Reviews ↑"
                                                            : "View Reviews ↓"}
                                                    </button>

                                                    {/* WRITTEN REVIEWS */}

                                                    {expandedReviews[driverId] && (

                                                        <div style={{
                                                            marginTop: "12px"
                                                        }}>

                                                            {reviews.length > 0 ? (

                                                                reviews.map((review) => (

                                                                    <div
                                                                        key={review._id}
                                                                        style={{
                                                                            padding: "10px",
                                                                            marginBottom: "10px",
                                                                            backgroundColor: "#ffffff",
                                                                            borderRadius: "8px",
                                                                            border: "1px solid #e2e8f0"
                                                                        }}
                                                                    >

                                                                        <p style={{
                                                                            fontWeight: "600",
                                                                            marginBottom: "5px"
                                                                        }}>
                                                                            {review.reviewer?.fullName || "Anonymous"}
                                                                        </p>

                                                                        <p style={{
                                                                            color: "#f59e0b",
                                                                            marginBottom: "5px"
                                                                        }}>
                                                                            {"★".repeat(review.rating)}
                                                                            {"☆".repeat(5 - review.rating)}
                                                                        </p>

                                                                        <p style={{
                                                                            margin: 0,
                                                                            color: "#475569"
                                                                        }}>
                                                                            {review.comment || "No written comment."}
                                                                        </p>

                                                                    </div>

                                                                ))

                                                            ) : (

                                                                <p>
                                                                    No written comments available.
                                                                </p>

                                                            )}

                                                        </div>

                                                    )}

                                                </>

                                            ) : (

                                                <p style={{
                                                    margin: 0,
                                                    color: "#64748b"
                                                }}>
                                                    No reviews yet. Be the first to review this driver!
                                                </p>

                                            )}

                                        </div>

                                        {/* DESCRIPTION */}

                                        {ride.description && (

                                            <p className="ride-description">
                                                {ride.description}
                                            </p>

                                        )}

                                        {/* BOOKING BUTTON */}

                                        <button
                                            className="book-ride-btn"
                                            onClick={() => handleBookRide(ride)}
                                            disabled={
                                                ride.availableSeats === 0 ||
                                                bookingRideId === ride._id
                                            }
                                        >

                                            {bookingRideId === ride._id
                                                ? "Opening Payment..."
                                                : ride.availableSeats > 0
                                                    ? "Book & Pay"
                                                    : "No Seats Available"
                                            }

                                        </button>

                                    </div>

                                );
                            })

                        ) : (

                            <div className="no-rides">

                                <h3>No rides found</h3>

                                <p>
                                    Try different pickup or destination
                                    locations.
                                </p>

                            </div>

                        )}

                    </div>

                )}

            </div>

        </div>
    );
};

export default FindRide;