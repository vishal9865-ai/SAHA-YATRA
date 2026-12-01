import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const OfferRide = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [formData, setFormData] = useState({
        pickup: "",
        destination: "",
        departureDate: "",
        availableSeats: "3",
        vehicle: "",
        farePerSeat: "",
        individualTravelCost: "",
        description: ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const fare = Number(formData.farePerSeat);
    const individualCost = Number(formData.individualTravelCost);

    const estimatedSaving = Math.max(
        0,
        individualCost - fare
    );

    // Convert a typed address into latitude and longitude.
    const getCoordinates = async (address) => {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(address)}`,
            {
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) {
            throw new Error("Location lookup failed. Please try again.");
        }

        const results = await response.json();

        if (!results || results.length === 0) {
            throw new Error(
                `Could not find coordinates for "${address}". Please enter a more specific location.`
            );
        }

        return {
            latitude: Number(results[0].lat),
            longitude: Number(results[0].lon)
        };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (
            formData.individualTravelCost === "" ||
            !Number.isFinite(individualCost) ||
            individualCost < 0
        ) {
            setError("Please enter a valid individual travel cost.");
            return;
        }

        if (
            formData.farePerSeat === "" ||
            !Number.isFinite(fare) ||
            fare < 0
        ) {
            setError("Please enter a valid fare per seat.");
            return;
        }

        if (individualCost < fare) {
            setError(
                "Individual travel cost should not be lower than the shared ride fare."
            );
            return;
        }

        try {
            setLoading(true);

            // Find pickup coordinates.
            const pickupCoordinates = await getCoordinates(
                formData.pickup
            );

            // Respect the public geocoding service's usage limit.
            await new Promise((resolve) => setTimeout(resolve, 1100));

            // Find destination coordinates.
            const destinationCoordinates = await getCoordinates(
                formData.destination
            );

            // Send ride details and coordinates to the backend.
            const rideData = {
                ...formData,

                availableSeats: Number(formData.availableSeats),
                farePerSeat: fare,
                individualTravelCost: individualCost,

                pickupLatitude: pickupCoordinates.latitude,
                pickupLongitude: pickupCoordinates.longitude,

                destinationLatitude: destinationCoordinates.latitude,
                destinationLongitude: destinationCoordinates.longitude
            };

            await API.post("/rides/publish", rideData);

            alert("Ride published successfully!");
            navigate("/dashboard");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to publish ride. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="offer-ride-page">
            <div className="offer-ride-container">

                <Link to="/dashboard" className="back-link">
                    ← Back to Dashboard
                </Link>

                <h1>Offer a Ride</h1>

                <p>
                    Hello {user?.fullName}! Share your journey
                    with fellow campus members.
                </p>

                {error && (
                    <div className="form-error">{error}</div>
                )}

                <form onSubmit={handleSubmit}>

                    <label>Pickup Location</label>
                    <input
                        type="text"
                        name="pickup"
                        placeholder="Enter pickup location"
                        value={formData.pickup}
                        onChange={handleChange}
                        required
                    />

                    <label>Destination</label>
                    <input
                        type="text"
                        name="destination"
                        placeholder="Enter destination"
                        value={formData.destination}
                        onChange={handleChange}
                        required
                    />

                    <label>Departure Date & Time</label>
                    <input
                        type="datetime-local"
                        name="departureDate"
                        min={
                            new Date(
                                Date.now() -
                                new Date().getTimezoneOffset() * 60000
                            ).toISOString().slice(0, 16)
                        }
                        value={formData.departureDate}
                        onChange={handleChange}
                        required
                    />

                    <label>Available Seats</label>
                    <input
                        type="number"
                        name="availableSeats"
                        min="1"
                        max="7"
                        value={formData.availableSeats}
                        onChange={handleChange}
                        required
                    />

                    <label>Vehicle Details</label>
                    <input
                        type="text"
                        name="vehicle"
                        placeholder="Example: Honda City"
                        value={formData.vehicle}
                        onChange={handleChange}
                        required
                    />

                    <label>Fare Per Seat (₹)</label>
                    <input
                        type="number"
                        name="farePerSeat"
                        min="0"
                        placeholder="Enter shared ride fare"
                        value={formData.farePerSeat}
                        onChange={handleChange}
                        required
                    />

                    <label>
                        Estimated Individual Travel Cost Per Passenger (₹)
                    </label>

                    <input
                        type="number"
                        name="individualTravelCost"
                        min="0"
                        placeholder="Example: 200"
                        value={formData.individualTravelCost}
                        onChange={handleChange}
                        required
                    />

                    <small style={{
                        display: "block",
                        color: "#64748b",
                        marginTop: "5px",
                        marginBottom: "15px"
                    }}>
                        Enter the estimated amount a passenger would
                        spend travelling individually.
                    </small>

                    {/* Savings Preview */}

                    {formData.farePerSeat !== "" &&
                        formData.individualTravelCost !== "" && (
                            <div style={{
                                background: "#dcfce7",
                                border: "1px solid #86efac",
                                padding: "15px",
                                borderRadius: "10px",
                                marginBottom: "20px"
                            }}>
                                <h3 style={{
                                    color: "#166534",
                                    margin: "0 0 8px"
                                }}>
                                    💰 Estimated Passenger Savings
                                </h3>

                                <p style={{
                                    color: "#166534",
                                    margin: 0,
                                    fontSize: "20px",
                                    fontWeight: "bold"
                                }}>
                                    ₹{estimatedSaving} per passenger
                                </p>
                            </div>
                        )}

                    <label>Additional Description</label>

                    <textarea
                        name="description"
                        placeholder="Add any additional information..."
                        value={formData.description}
                        onChange={handleChange}
                    />

                    <button type="submit" disabled={loading}>
                        {loading
                            ? "Finding locations and publishing..."
                            : "Publish Ride"}
                    </button>

                </form>
            </div>
        </div>
    );
};

export default OfferRide;