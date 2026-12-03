import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const COST_PER_KM = 11;

const OfferRide = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [formData, setFormData] = useState({
        pickup: "",
        destination: "",
        departureDate: "",
        availableSeats: "3",
        vehicle: "",
        description: ""
    });

    const [loading, setLoading] = useState(false);
    const [calculating, setCalculating] = useState(false);
    const [error, setError] = useState("");
    const [estimate, setEstimate] = useState(null);

    // HANDLE FORM CHANGES
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        if (name === "pickup" || name === "destination") {
            setEstimate(null);
        }
    };

    // GET COORDINATES FROM LOCATION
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
            throw new Error(
                "Location lookup failed. Please try again."
            );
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

    // HAVERSINE DISTANCE CALCULATION
    const calculateDistance = (
        latitude1,
        longitude1,
        latitude2,
        longitude2
    ) => {
        const toRadians = degrees =>
            degrees * (Math.PI / 180);

        const earthRadius = 6371;

        const latDifference = toRadians(
            latitude2 - latitude1
        );

        const lonDifference = toRadians(
            longitude2 - longitude1
        );

        const a =
            Math.sin(latDifference / 2) ** 2 +
            Math.cos(toRadians(latitude1)) *
            Math.cos(toRadians(latitude2)) *
            Math.sin(lonDifference / 2) ** 2;

        const c = 2 * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        );

        return Number(
            (earthRadius * c).toFixed(2)
        );
    };

    // CALCULATE RIDE COST
    const calculateRideEstimate = async () => {
        if (
            !formData.pickup.trim() ||
            !formData.destination.trim()
        ) {
            throw new Error(
                "Please enter both pickup and destination locations."
            );
        }

        if (
            formData.pickup.trim().toLowerCase() ===
            formData.destination.trim().toLowerCase()
        ) {
            throw new Error(
                "Pickup and destination must be different."
            );
        }

        const seats = Number(formData.availableSeats);

        if (
            !Number.isInteger(seats) ||
            seats < 1 ||
            seats > 7
        ) {
            throw new Error(
                "Available seats must be between 1 and 7."
            );
        }

        const pickupCoordinates = await getCoordinates(
            formData.pickup
        );

        await new Promise(resolve =>
            setTimeout(resolve, 1100)
        );

        const destinationCoordinates = await getCoordinates(
            formData.destination
        );

        const distanceKm = calculateDistance(
            pickupCoordinates.latitude,
            pickupCoordinates.longitude,
            destinationCoordinates.latitude,
            destinationCoordinates.longitude
        );

        if (distanceKm <= 0) {
            throw new Error(
                "Pickup and destination must be different locations."
            );
        }

        const totalTravelCost = Number(
            (distanceKm * COST_PER_KM).toFixed(2)
        );

        const farePerSeat = Number(
            (totalTravelCost / seats).toFixed(2)
        );

        return {
            pickupCoordinates,
            destinationCoordinates,
            distanceKm,
            totalTravelCost,
            farePerSeat
        };
    };

    // CALCULATE ESTIMATE
    const handleCalculateEstimate = async () => {
        setError("");
        setEstimate(null);

        try {
            setCalculating(true);

            const result = await calculateRideEstimate();

            setEstimate({
                ...result,
                pickup: formData.pickup.trim(),
                destination: formData.destination.trim()
            });

        } catch (err) {
            setError(
                err.message ||
                "Unable to calculate ride cost."
            );
        } finally {
            setCalculating(false);
        }
    };

    // PUBLISH RIDE
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);

            let calculatedEstimate = estimate;

            if (
                !calculatedEstimate ||
                calculatedEstimate.pickup !== formData.pickup.trim() ||
                calculatedEstimate.destination !== formData.destination.trim()
            ) {
                calculatedEstimate = await calculateRideEstimate();

                setEstimate({
                    ...calculatedEstimate,
                    pickup: formData.pickup.trim(),
                    destination: formData.destination.trim()
                });
            }

            const rideData = {
                pickup: formData.pickup.trim(),

                destination: formData.destination.trim(),

                departureDate: formData.departureDate,

                availableSeats: Number(
                    formData.availableSeats
                ),

                vehicle: formData.vehicle.trim(),

                description: formData.description,

                pickupLatitude:
                    calculatedEstimate.pickupCoordinates.latitude,

                pickupLongitude:
                    calculatedEstimate.pickupCoordinates.longitude,

                destinationLatitude:
                    calculatedEstimate.destinationCoordinates.latitude,

                destinationLongitude:
                    calculatedEstimate.destinationCoordinates.longitude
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

    // CURRENT FARE PREVIEW
    const currentSeats = Number(formData.availableSeats);

    const currentFarePerSeat =
        estimate && currentSeats >= 1 && currentSeats <= 7
            ? Number(
                (estimate.totalTravelCost / currentSeats).toFixed(2)
            )
            : 0;

    const formatCurrency = amount =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        })}`;

    // PAGE UI
    return (
        <main className="premium-offer-page">

            <style>{`

                .premium-offer-page {
                    min-height: calc(100vh - 78px);
                    padding: 38px 24px 65px;
                    background: #0b1120;
                    color: #f1f5f9;
                }

                .premium-offer-container {
                    width: 100%;
                    max-width: 1080px;
                    margin: 0 auto;
                }

                /* TOP BAR */

                .offer-topbar {
                    margin-bottom: 32px;
                }

                .offer-back-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 9px;
                    color: #a7b3c5;
                    font-size: 12px;
                    font-weight: 650;
                    text-decoration: none;
                    transition: color 0.2s;
                }

                .offer-back-link:hover {
                    color: #18c58f;
                }

                .offer-back-link span {
                    font-size: 18px;
                }

                /* HEADER */

                .offer-page-heading {
                    margin-bottom: 30px;
                }

                .offer-eyebrow {
                    display: block;
                    margin-bottom: 10px;
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.8px;
                }

                .offer-page-heading h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(29px, 4vw, 37px);
                    font-weight: 800;
                    letter-spacing: -1.3px;
                }

                .offer-page-heading p {
                    max-width: 570px;
                    margin: 11px 0 0;
                    color: #8998ad;
                    font-size: 13px;
                    line-height: 1.7;
                }

                .offer-user-name {
                    color: #18c58f;
                    font-weight: 700;
                }

                /* MAIN LAYOUT */

                .offer-layout {
                    display: grid;
                    grid-template-columns: minmax(0, 1.55fr) minmax(270px, 0.8fr);
                    align-items: start;
                    gap: 22px;
                }

                .offer-form-panel {
                    min-width: 0;
                    padding: 25px;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    background: #111a2d;
                }

                .offer-panel-heading {
                    padding-bottom: 19px;
                    margin-bottom: 23px;
                    border-bottom: 1px solid #29374d;
                }

                .offer-panel-heading h2 {
                    margin: 0;
                    color: #e8eef7;
                    font-size: 17px;
                    font-weight: 750;
                }

                .offer-panel-heading p {
                    margin: 7px 0 0;
                    color: #8190a5;
                    font-size: 11px;
                    line-height: 1.6;
                }

                /* FORM */

                .offer-form {
                    display: flex;
                    flex-direction: column;
                    gap: 19px;
                }

                .offer-form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    min-width: 0;
                }

                .offer-form-group label {
                    color: #cbd5e1;
                    font-size: 11px;
                    font-weight: 700;
                }

                .offer-form-group label span {
                    color: #f87171;
                }

                .offer-form-group input,
                .offer-form-group textarea {
                    width: 100%;
                    box-sizing: border-box;
                    padding: 13px 14px;
                    border: 1px solid #34445d;
                    border-radius: 8px;
                    outline: none;
                    background: #0b1120;
                    color: #f1f5f9;
                    font-family: inherit;
                    font-size: 12px;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }

                .offer-form-group input {
                    min-height: 45px;
                }

                .offer-form-group input::placeholder,
                .offer-form-group textarea::placeholder {
                    color: #64748b;
                }

                .offer-form-group input:focus,
                .offer-form-group textarea:focus {
                    border-color: #18c58f;
                    box-shadow: 0 0 0 3px rgba(24, 197, 143, 0.08);
                }

                .offer-form-group input::-webkit-calendar-picker-indicator {
                    filter: invert(0.8);
                    cursor: pointer;
                }

                .offer-form-group textarea {
                    min-height: 110px;
                    resize: vertical;
                    line-height: 1.6;
                }

                .offer-form-row {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 15px;
                }

                .offer-form-hint {
                    color: #718198;
                    font-size: 10px;
                    line-height: 1.5;
                }

                /* LOCATION FIELD */

                .offer-location-field {
                    position: relative;
                }

                .offer-location-indicator {
                    position: absolute;
                    top: 50%;
                    left: 13px;
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    transform: translateY(-50%);
                    pointer-events: none;
                }

                .offer-location-indicator.pickup {
                    background: #18c58f;
                    box-shadow: 0 0 0 4px rgba(24, 197, 143, 0.1);
                }

                .offer-location-indicator.destination {
                    background: #60a5fa;
                    box-shadow: 0 0 0 4px rgba(96, 165, 250, 0.1);
                }

                .offer-location-field input {
                    padding-left: 34px;
                }

                /* CALCULATE BUTTON */

                .offer-calculate-btn {
                    width: 100%;
                    min-height: 45px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 9px;
                    padding: 12px;
                    border: 1px solid #34445d;
                    border-radius: 8px;
                    background: #172238;
                    color: #dce5f1;
                    font-size: 11px;
                    font-weight: 750;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .offer-calculate-btn:hover:not(:disabled) {
                    border-color: #18c58f;
                    background: rgba(24, 197, 143, 0.07);
                    color: #42d9a8;
                }

                .offer-calculate-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* SUBMIT BUTTON */

                .offer-publish-btn {
                    width: 100%;
                    min-height: 48px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    padding: 13px 18px;
                    margin-top: 4px;
                    border: 1px solid #18c58f;
                    border-radius: 8px;
                    background: #18c58f;
                    color: #06251c;
                    font-size: 12px;
                    font-weight: 850;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .offer-publish-btn:hover:not(:disabled) {
                    border-color: #12a979;
                    background: #12a979;
                    transform: translateY(-1px);
                }

                .offer-publish-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                    transform: none;
                }

                /* ERROR */

                .offer-form-error {
                    padding: 13px 15px;
                    margin-bottom: 20px;
                    border: 1px solid rgba(248, 113, 113, 0.25);
                    border-radius: 8px;
                    background: rgba(248, 113, 113, 0.07);
                    color: #fca5a5;
                    font-size: 11px;
                    line-height: 1.6;
                }

                /* COST SIDEBAR */

                .offer-sidebar {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }

                .offer-cost-panel {
                    padding: 21px;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    background: #111a2d;
                }

                .offer-cost-panel h3 {
                    margin: 0;
                    color: #e8eef7;
                    font-size: 15px;
                    font-weight: 750;
                }

                .offer-cost-panel-intro {
                    margin: 8px 0 19px;
                    color: #8190a5;
                    font-size: 10px;
                    line-height: 1.7;
                }

                .offer-cost-rate {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 10px;
                    padding: 12px 0;
                    border-top: 1px solid #29374d;
                    border-bottom: 1px solid #29374d;
                }

                .offer-cost-rate span {
                    color: #8998ad;
                    font-size: 10px;
                }

                .offer-cost-rate strong {
                    color: #18c58f;
                    font-size: 15px;
                }

                .offer-cost-empty {
                    padding: 23px 14px;
                    margin-top: 15px;
                    border: 1px dashed #34445d;
                    border-radius: 9px;
                    background: #0b1120;
                    text-align: center;
                }

                .offer-cost-empty-mark {
                    width: 37px;
                    height: 37px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 12px;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 10px;
                    background: rgba(24, 197, 143, 0.07);
                    color: #18c58f;
                    font-size: 16px;
                    font-weight: 800;
                }

                .offer-cost-empty p {
                    margin: 0;
                    color: #8190a5;
                    font-size: 10px;
                    line-height: 1.7;
                }

                /* ESTIMATE RESULT */

                .offer-estimate-result {
                    padding: 17px;
                    margin-top: 15px;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 9px;
                    background: rgba(24, 197, 143, 0.045);
                }

                .offer-estimate-title {
                    display: block;
                    margin-bottom: 14px;
                    color: #18c58f;
                    font-size: 9px;
                    font-weight: 800;
                    letter-spacing: 1.2px;
                }

                .offer-estimate-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                    padding: 10px 0;
                    border-bottom: 1px solid #29374d;
                }

                .offer-estimate-row:last-of-type {
                    border-bottom: none;
                }

                .offer-estimate-row span {
                    color: #8998ad;
                    font-size: 10px;
                }

                .offer-estimate-row strong {
                    color: #dce5f1;
                    font-size: 11px;
                    font-weight: 700;
                    text-align: right;
                }

                .offer-estimate-total {
                    padding: 13px;
                    margin-top: 13px;
                    border: 1px solid rgba(24, 197, 143, 0.18);
                    border-radius: 8px;
                    background: rgba(24, 197, 143, 0.07);
                }

                .offer-estimate-total span {
                    display: block;
                    margin-bottom: 7px;
                    color: #8998ad;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.7px;
                }

                .offer-estimate-total strong {
                    color: #42d9a8;
                    font-size: 25px;
                    font-weight: 850;
                    letter-spacing: -0.5px;
                }

                .offer-estimate-total small {
                    display: block;
                    margin-top: 5px;
                    color: #8190a5;
                    font-size: 9px;
                }

                .offer-estimate-note {
                    margin: 12px 0 0;
                    color: #718198;
                    font-size: 9px;
                    line-height: 1.7;
                }

                /* INFORMATION PANEL */

                .offer-info-panel {
                    padding: 19px;
                    border: 1px solid #29374d;
                    border-radius: 11px;
                    background: #172238;
                }

                .offer-info-panel h3 {
                    margin: 0 0 13px;
                    color: #e8eef7;
                    font-size: 12px;
                    font-weight: 750;
                }

                .offer-info-item {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    margin-top: 13px;
                }

                .offer-info-number {
                    width: 21px;
                    height: 21px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 6px;
                    background: rgba(24, 197, 143, 0.08);
                    color: #18c58f;
                    font-size: 9px;
                    font-weight: 800;
                }

                .offer-info-item p {
                    margin: 2px 0 0;
                    color: #a7b3c5;
                    font-size: 10px;
                    line-height: 1.6;
                }

                /* RESPONSIVE */

                @media (max-width: 850px) {
                    .offer-layout {
                        grid-template-columns: 1fr;
                    }

                    .offer-sidebar {
                        display: grid;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        align-items: start;
                    }
                }

                @media (max-width: 600px) {
                    .premium-offer-page {
                        padding: 25px 14px 45px;
                    }

                    .offer-page-heading h1 {
                        font-size: 29px;
                    }

                    .offer-page-heading p {
                        font-size: 11px;
                    }

                    .offer-form-panel {
                        padding: 17px;
                    }

                    .offer-sidebar {
                        grid-template-columns: 1fr;
                    }

                    .offer-form-row {
                        gap: 11px;
                    }
                }

                @media (max-width: 390px) {
                    .premium-offer-page {
                        padding-left: 10px;
                        padding-right: 10px;
                    }

                    .offer-form-panel {
                        padding: 14px;
                    }

                    .offer-form-row {
                        grid-template-columns: 1fr;
                    }
                }

            `}</style>

            <div className="premium-offer-container">

                {/* TOP BAR */}

                <div className="offer-topbar">
                    <Link
                        to="/dashboard"
                        className="offer-back-link"
                    >
                        <span>←</span>
                        Back to Dashboard
                    </Link>
                </div>

                {/* PAGE HEADING */}

                <header className="offer-page-heading">

                    <span className="offer-eyebrow">
                        SHARE YOUR JOURNEY
                    </span>

                    <h1>Offer a Ride</h1>

                    <p>
                        Hello{" "}
                        <span className="offer-user-name">
                            {user?.fullName || "there"}
                        </span>
                        . Publish your journey, share travel costs
                        and connect with fellow campus members.
                    </p>

                </header>

                {/* MAIN LAYOUT */}

                <div className="offer-layout">

                    {/* FORM PANEL */}

                    <section className="offer-form-panel">

                        <div className="offer-panel-heading">
                            <h2>Journey Details</h2>
                            <p>
                                Enter your route and travel information
                                to publish your ride.
                            </p>
                        </div>

                        {error && (
                            <div className="offer-form-error">
                                {error}
                            </div>
                        )}

                        <form
                            className="offer-form"
                            onSubmit={handleSubmit}
                        >

                            {/* PICKUP AND DESTINATION */}

                            <div className="offer-form-group">

                                <label>
                                    Pickup Location <span>*</span>
                                </label>

                                <div className="offer-location-field">

                                    <span className="offer-location-indicator pickup"></span>

                                    <input
                                        type="text"
                                        name="pickup"
                                        placeholder="Enter your starting location"
                                        value={formData.pickup}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                            </div>

                            <div className="offer-form-group">

                                <label>
                                    Destination <span>*</span>
                                </label>

                                <div className="offer-location-field">

                                    <span className="offer-location-indicator destination"></span>

                                    <input
                                        type="text"
                                        name="destination"
                                        placeholder="Enter your destination"
                                        value={formData.destination}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                            </div>

                            {/* DEPARTURE */}

                            <div className="offer-form-group">

                                <label>
                                    Departure Date & Time <span>*</span>
                                </label>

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

                            </div>

                            {/* SEATS AND VEHICLE */}

                            <div className="offer-form-row">

                                <div className="offer-form-group">

                                    <label>
                                        Available Seats <span>*</span>
                                    </label>

                                    <input
                                        type="number"
                                        name="availableSeats"
                                        min="1"
                                        max="7"
                                        value={formData.availableSeats}
                                        onChange={handleChange}
                                        required
                                    />

                                    <span className="offer-form-hint">
                                        Between 1 and 7 seats.
                                    </span>

                                </div>

                                <div className="offer-form-group">

                                    <label>
                                        Vehicle Details <span>*</span>
                                    </label>

                                    <input
                                        type="text"
                                        name="vehicle"
                                        placeholder="Example: Honda City"
                                        value={formData.vehicle}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                            </div>

                            {/* CALCULATE FARE */}

                            <button
                                type="button"
                                className="offer-calculate-btn"
                                onClick={handleCalculateEstimate}
                                disabled={calculating || loading}
                            >
                                {calculating
                                    ? "Calculating Distance..."
                                    : "Calculate Distance & Fare"}
                            </button>

                            {/* DESCRIPTION */}

                            <div className="offer-form-group">

                                <label>
                                    Additional Description
                                </label>

                                <textarea
                                    name="description"
                                    placeholder="Add useful information about your journey, pickup arrangements or travel preferences..."
                                    value={formData.description}
                                    onChange={handleChange}
                                />

                            </div>

                            {/* PUBLISH */}

                            <button
                                type="submit"
                                className="offer-publish-btn"
                                disabled={loading || calculating}
                            >
                                {loading
                                    ? "Publishing Ride..."
                                    : "Publish Ride"}
                                {!loading && <span>→</span>}
                            </button>

                        </form>

                    </section>

                    {/* SIDEBAR */}

                    <aside className="offer-sidebar">

                        {/* COST PANEL */}

                        <section className="offer-cost-panel">

                            <h3>Fare Estimate</h3>

                            <p className="offer-cost-panel-intro">
                                Review your estimated journey distance
                                and fare per passenger before publishing.
                            </p>

                            <div className="offer-cost-rate">

                                <span>Rate per kilometre</span>

                                <strong>
                                    ₹{COST_PER_KM}
                                </strong>

                            </div>

                            {!estimate ? (

                                <div className="offer-cost-empty">

                                    <div className="offer-cost-empty-mark">
                                        ₹
                                    </div>

                                    <p>
                                        Enter your pickup and destination,
                                        then calculate your estimated
                                        distance and fare.
                                    </p>

                                </div>

                            ) : (

                                <div className="offer-estimate-result">

                                    <span className="offer-estimate-title">
                                        ESTIMATED JOURNEY COST
                                    </span>

                                    <div className="offer-estimate-row">
                                        <span>Estimated distance</span>
                                        <strong>
                                            {estimate.distanceKm} km
                                        </strong>
                                    </div>

                                    <div className="offer-estimate-row">
                                        <span>Rate per kilometre</span>
                                        <strong>
                                            ₹{COST_PER_KM}
                                        </strong>
                                    </div>

                                    <div className="offer-estimate-row">
                                        <span>Total ride cost</span>
                                        <strong>
                                            {formatCurrency(estimate.totalTravelCost)}
                                        </strong>
                                    </div>

                                    <div className="offer-estimate-row">
                                        <span>Available seats</span>
                                        <strong>
                                            {formData.availableSeats}
                                        </strong>
                                    </div>

                                    <div className="offer-estimate-total">

                                        <span>ESTIMATED FARE PER SEAT</span>

                                        <strong>
                                            {formatCurrency(currentFarePerSeat)}
                                        </strong>

                                        <small>
                                            Based on {currentSeats} available seats
                                        </small>

                                    </div>

                                    <p className="offer-estimate-note">
                                        This is an estimated straight-line
                                        distance. The server independently
                                        calculates the final ride fare.
                                    </p>

                                </div>

                            )}

                        </section>

                        {/* INFORMATION PANEL */}

                        <section className="offer-info-panel">

                            <h3>Before You Publish</h3>

                            <div className="offer-info-item">
                                <span className="offer-info-number">01</span>
                                <p>
                                    Enter accurate pickup and destination
                                    locations for better coordination.
                                </p>
                            </div>

                            <div className="offer-info-item">
                                <span className="offer-info-number">02</span>
                                <p>
                                    Confirm your departure date, available
                                    seats and vehicle details.
                                </p>
                            </div>

                            <div className="offer-info-item">
                                <span className="offer-info-number">03</span>
                                <p>
                                    Calculate the estimated fare and review
                                    your journey details before publishing.
                                </p>
                            </div>

                        </section>

                    </aside>

                </div>

            </div>

        </main>
    );
};

export default OfferRide;