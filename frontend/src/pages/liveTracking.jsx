import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMap
} from "react-leaflet";

import { io } from "socket.io-client";
import L from "leaflet";

import { useAuth } from "../context/AuthContext";

import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png"
});

const SOCKET_URL = "http://localhost:5000";

// Automatically center map on driver location
const MapUpdater = ({ location }) => {
    const map = useMap();

    useEffect(() => {
        if (location) {
            map.setView(
                [location.latitude, location.longitude],
                15
            );
        }
    }, [location, map]);

    return null;
};

function LiveTracking() {
    const { rideId } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();

    const [socket, setSocket] = useState(null);
    const [location, setLocation] = useState(null);

    const [liveStatus, setLiveStatus] = useState("inactive");
    const [isDriver, setIsDriver] = useState(false);
    const [isPassenger, setIsPassenger] = useState(false);

    const [message, setMessage] = useState("Connecting to server...");
    const [connected, setConnected] = useState(false);
    const [joined, setJoined] = useState(false);

    // SOS states
    const [sendingSOS, setSendingSOS] = useState(false);
    const [sosAlert, setSosAlert] = useState(null);
    const [sosMessage, setSosMessage] = useState("");

    const watchId = useRef(null);

    // Stop GPS sharing
    const stopLocationSharing = () => {
        if (watchId.current !== null) {
            navigator.geolocation.clearWatch(watchId.current);
            watchId.current = null;
        }
    };

    // Connect to Socket.IO and automatically join ride
    useEffect(() => {
        if (!token) {
            setMessage("Please login to continue.");
            return;
        }

        const newSocket = io(SOCKET_URL, {
            auth: { token }
        });

        setSocket(newSocket);

        newSocket.on("connect", () => {
            setConnected(true);
            setMessage("Connected. Joining your ride...");

            newSocket.emit("join-ride", rideId, (response) => {
                if (!response?.success) {
                    setMessage(
                        response?.message || "Unable to join ride."
                    );
                    setJoined(false);
                    return;
                }

                setIsDriver(Boolean(response.isDriver));
                setIsPassenger(Boolean(response.isPassenger));

                setLiveStatus(response.liveStatus || "inactive");
                setJoined(true);

                const currentLocation = response.currentLocation;

                if (
                    currentLocation?.latitude !== null &&
                    currentLocation?.latitude !== undefined &&
                    currentLocation?.longitude !== null &&
                    currentLocation?.longitude !== undefined
                ) {
                    setLocation({
                        latitude: currentLocation.latitude,
                        longitude: currentLocation.longitude
                    });
                }

                setMessage(
                    response.isDriver
                        ? response.liveStatus === "live"
                            ? "Your ride is live. You can share your GPS location."
                            : "You are the driver. You can start your ride."
                        : "You joined successfully. Waiting for driver's location."
                );
            });
        });

        newSocket.on("connect_error", (error) => {
            setConnected(false);
            setMessage(error.message || "Connection failed.");
        });

        newSocket.on("disconnect", () => {
            setConnected(false);
            setJoined(false);
        });

        newSocket.on("location-updated", (data) => {
            if (data.rideId === rideId) {
                setLocation({
                    latitude: data.latitude,
                    longitude: data.longitude
                });
            }
        });

        newSocket.on("ride-started", (data) => {
            if (data.rideId === rideId) {
                setLiveStatus("live");
                setMessage(
                    "Driver has started the ride. Live tracking is active."
                );
            }
        });

        newSocket.on("ride-ended", (data) => {
            if (data.rideId === rideId) {
                stopLocationSharing();
                setLiveStatus("ended");
                setMessage("Live tracking has ended.");
            }
        });

        // Receive SOS alerts from ride participants
        newSocket.on("sos-received", (data) => {
            if (String(data.rideId) === String(rideId)) {
                setSosAlert(data);
            }
        });

        return () => {
            stopLocationSharing();
            newSocket.disconnect();
        };
    }, [token, rideId]);

    // Driver starts ride and shares GPS
    const startRide = () => {
        if (!socket || !socket.connected || !joined) {
            setMessage("Please wait until you join the ride.");
            return;
        }

        if (!isDriver) {
            setMessage("Only the driver can start the ride.");
            return;
        }

        if (liveStatus === "live") {
            setMessage("Your ride has already started.");
            return;
        }

        if (liveStatus === "ended") {
            setMessage("This ride has already ended.");
            return;
        }

        if (!navigator.geolocation) {
            setMessage("Your browser does not support GPS location.");
            return;
        }

        if (watchId.current !== null) {
            return;
        }

        socket.emit("start-ride", rideId, (response) => {
            if (!response?.success) {
                setMessage(
                    response?.message || "Unable to start ride."
                );
                return;
            }

            setLiveStatus("live");
            setMessage("Ride started! Waiting for GPS location...");

            watchId.current = navigator.geolocation.watchPosition(
                (position) => {
                    const latitude = position.coords.latitude;
                    const longitude = position.coords.longitude;

                    socket.emit(
                        "update-location",
                        {
                            rideId,
                            latitude,
                            longitude
                        },
                        (locationResponse) => {
                            if (locationResponse?.success) {
                                setLocation({
                                    latitude,
                                    longitude
                                });

                                setMessage(
                                    "Your ride is live. Location is being shared."
                                );
                            } else {
                                setMessage(
                                    locationResponse?.message ||
                                    "Unable to update location."
                                );
                            }
                        }
                    );
                },
                (error) => {
                    setMessage("GPS error: " + error.message);
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 5000,
                    timeout: 10000
                }
            );
        });
    };

    // Driver ends tracking
    const endRide = () => {
        if (!socket || !socket.connected) {
            setMessage("Server is not connected.");
            return;
        }

        if (!isDriver) {
            setMessage("Only the driver can end tracking.");
            return;
        }

        socket.emit("end-ride", rideId, (response) => {
            if (!response?.success) {
                setMessage(
                    response?.message || "Unable to end tracking."
                );
                return;
            }

            stopLocationSharing();

            setLiveStatus("ended");
            setMessage("Live tracking ended successfully.");
        });
    };

    // Send Emergency SOS
    const sendSOS = () => {
        if (!socket || !socket.connected || !joined) {
            setMessage("Please wait until you join the ride.");
            return;
        }

        if (liveStatus !== "live") {
            setMessage("SOS is available only during an active ride.");
            return;
        }

        if (sendingSOS) {
            return;
        }

        setSendingSOS(true);

        const sendAlert = (latitude = null, longitude = null) => {
            socket.emit(
                "send-sos",
                {
                    rideId,
                    message:
                        sosMessage.trim() ||
                        "Emergency! I need help.",
                    latitude,
                    longitude
                },
                (response) => {
                    setSendingSOS(false);

                    if (!response?.success) {
                        setMessage(
                            response?.message || "Unable to send SOS alert."
                        );
                        return;
                    }

                    if (response.alert) {
                        setSosAlert(response.alert);
                    }

                    setMessage(
                        "Emergency SOS alert sent to ride participants."
                    );

                    setSosMessage("");
                }
            );
        };

        if (!navigator.geolocation) {
            sendAlert();
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                sendAlert(
                    position.coords.latitude,
                    position.coords.longitude
                );
            },
            () => {
                sendAlert();
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 5000
            }
        );
    };

    const emergencyContact = sosAlert?.emergencyContact;

    const statusLabel = {
        inactive: "Not Started",
        live: "Live",
        ended: "Ended"
    };

    return (
        <main className="sy-tracking-page">

            <style>{`
                .sy-tracking-page {
                    min-height: calc(100vh - 70px);
                    padding: 38px 5% 65px;
                    background: #0b1120;
                    color: #f1f5f9;
                    font-family: inherit;
                }

                .sy-tracking-container {
                    max-width: 1200px;
                    margin: 0 auto;
                }

                .sy-tracking-back {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 25px;
                    padding: 0;
                    border: none;
                    background: transparent;
                    color: #8d9bb0;
                    font-family: inherit;
                    font-size: 12px;
                    font-weight: 650;
                    cursor: pointer;
                    transition: color 0.2s ease;
                }

                .sy-tracking-back:hover {
                    color: #18c58f;
                }

                .sy-tracking-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    flex-wrap: wrap;
                    gap: 20px;
                    margin-bottom: 25px;
                }

                .sy-tracking-eyebrow {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 12px;
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.8px;
                }

                .sy-tracking-eyebrow::before {
                    content: "";
                    width: 23px;
                    height: 2px;
                    background: #18c58f;
                }

                .sy-tracking-header h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(28px, 4vw, 38px);
                    font-weight: 850;
                    letter-spacing: -1.2px;
                }

                .sy-tracking-header p {
                    margin: 10px 0 0;
                    color: #8998ad;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .sy-tracking-status-group {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 9px;
                }

                .sy-tracking-status-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 9px 13px;
                    border: 1px solid #29374d;
                    border-radius: 5px;
                    background: #111a2d;
                    color: #a7b3c5;
                    font-size: 10px;
                    font-weight: 750;
                    text-transform: uppercase;
                    letter-spacing: 0.4px;
                }

                .sy-status-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: #f87171;
                }

                .sy-status-dot.online {
                    background: #18c58f;
                    box-shadow: 0 0 8px rgba(24, 197, 143, 0.45);
                }

                .sy-status-dot.live {
                    background: #18c58f;
                    box-shadow: 0 0 8px rgba(24, 197, 143, 0.45);
                }

                .sy-status-dot.ended {
                    background: #8998ad;
                }

                .sy-tracking-overview {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 13px;
                    margin-bottom: 20px;
                }

                .sy-tracking-overview-card {
                    padding: 17px 19px;
                    border: 1px solid #29374d;
                    border-radius: 7px;
                    background: #111a2d;
                }

                .sy-tracking-overview-card span {
                    display: block;
                    margin-bottom: 8px;
                    color: #718198;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.8px;
                    text-transform: uppercase;
                }

                .sy-tracking-overview-card strong {
                    color: #e8eef7;
                    font-size: 13px;
                    font-weight: 800;
                }

                .sy-tracking-panel {
                    margin-bottom: 20px;
                    padding: 21px;
                    border: 1px solid #29374d;
                    border-radius: 8px;
                    background: #111a2d;
                }

                .sy-tracking-panel-heading {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 12px;
                    margin-bottom: 17px;
                }

                .sy-tracking-panel-heading h2 {
                    margin: 0;
                    color: #e8eef7;
                    font-size: 14px;
                    font-weight: 800;
                }

                .sy-tracking-panel-heading span {
                    color: #718198;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.8px;
                }

                .sy-tracking-controls {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                }

                .sy-tracking-button {
                    min-height: 42px;
                    padding: 0 19px;
                    border-radius: 5px;
                    font-family: inherit;
                    font-size: 10px;
                    font-weight: 850;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .sy-tracking-start {
                    border: 1px solid #18c58f;
                    background: #18c58f;
                    color: #061710;
                }

                .sy-tracking-start:hover:not(:disabled) {
                    border-color: #12a979;
                    background: #12a979;
                }

                .sy-tracking-end {
                    border: 1px solid #713b49;
                    background: rgba(248, 113, 113, 0.1);
                    color: #fca5a5;
                }

                .sy-tracking-end:hover:not(:disabled) {
                    border-color: #f87171;
                    background: rgba(248, 113, 113, 0.17);
                }

                .sy-tracking-button:disabled {
                    opacity: 0.4;
                    cursor: not-allowed;
                }

                .sy-tracking-role-message {
                    padding: 14px 16px;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 5px;
                    background: rgba(24, 197, 143, 0.06);
                    color: #a7cabb;
                    font-size: 11px;
                    line-height: 1.7;
                }

                .sy-tracking-status-message {
                    display: flex;
                    align-items: flex-start;
                    gap: 11px;
                    margin-bottom: 20px;
                    padding: 14px 16px;
                    border: 1px solid #29374d;
                    border-radius: 6px;
                    background: #111a2d;
                    color: #a7b3c5;
                    font-size: 11px;
                    line-height: 1.7;
                }

                .sy-tracking-status-message::before {
                    content: "";
                    flex: 0 0 7px;
                    width: 7px;
                    height: 7px;
                    margin-top: 5px;
                    border-radius: 50%;
                    background: #18c58f;
                }

                .sy-tracking-map-panel {
                    overflow: hidden;
                    margin-bottom: 20px;
                    border: 1px solid #29374d;
                    border-radius: 8px;
                    background: #111a2d;
                }

                .sy-tracking-map-heading {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                    padding: 17px 20px;
                    border-bottom: 1px solid #29374d;
                }

                .sy-tracking-map-heading h2 {
                    margin: 0;
                    color: #e8eef7;
                    font-size: 13px;
                    font-weight: 800;
                }

                .sy-tracking-map-heading span {
                    color: #718198;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.6px;
                }

                .sy-tracking-map {
                    width: 100%;
                    height: 460px;
                    background: #172238;
                }

                .sy-tracking-map .leaflet-container {
                    width: 100%;
                    height: 100%;
                    background: #172238;
                    z-index: 1;
                }

                .sy-tracking-map .leaflet-control-attribution {
                    font-size: 9px;
                }

                .sy-tracking-location-card {
                    padding: 20px;
                    border: 1px solid #29374d;
                    border-radius: 7px;
                    background: #111a2d;
                }

                .sy-tracking-location-card h3 {
                    margin: 0 0 16px;
                    color: #e8eef7;
                    font-size: 13px;
                    font-weight: 800;
                }

                .sy-tracking-coordinates {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 12px;
                }

                .sy-tracking-coordinate {
                    padding: 13px;
                    border: 1px solid #29374d;
                    border-radius: 5px;
                    background: #0e192b;
                }

                .sy-tracking-coordinate span {
                    display: block;
                    margin-bottom: 7px;
                    color: #718198;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.6px;
                    text-transform: uppercase;
                }

                .sy-tracking-coordinate strong {
                    color: #cbd5e1;
                    font-size: 12px;
                    font-weight: 750;
                    overflow-wrap: anywhere;
                }

                .sy-tracking-no-location {
                    color: #8998ad;
                    font-size: 11px;
                }

                .sy-sos-panel {
                    border-color: rgba(248, 113, 113, 0.28);
                }

                .sy-sos-panel .sy-tracking-panel-heading h2 {
                    color: #fca5a5;
                }

                .sy-sos-description {
                    margin: -5px 0 17px;
                    color: #8998ad;
                    font-size: 11px;
                    line-height: 1.8;
                }

                .sy-sos-textarea {
                    width: 100%;
                    min-height: 95px;
                    box-sizing: border-box;
                    resize: vertical;
                    padding: 13px;
                    outline: none;
                    border: 1px solid #34445d;
                    border-radius: 5px;
                    background: #0e192b;
                    color: #f1f5f9;
                    font-family: inherit;
                    font-size: 11px;
                }

                .sy-sos-textarea::placeholder {
                    color: #718198;
                }

                .sy-sos-textarea:focus {
                    border-color: #f87171;
                }

                .sy-sos-button {
                    min-height: 43px;
                    margin-top: 12px;
                    padding: 0 19px;
                    border: 1px solid #ef6262;
                    border-radius: 5px;
                    background: #dc4e4e;
                    color: #ffffff;
                    font-family: inherit;
                    font-size: 10px;
                    font-weight: 850;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .sy-sos-button:hover:not(:disabled) {
                    background: #c93e3e;
                }

                .sy-sos-button:disabled {
                    opacity: 0.4;
                    cursor: not-allowed;
                }

                .sy-sos-disabled {
                    margin: 11px 0 0;
                    color: #f0a1a1;
                    font-size: 10px;
                }

                .sy-sos-alert {
                    margin-bottom: 20px;
                    padding: 22px;
                    border: 1px solid rgba(248, 113, 113, 0.5);
                    border-radius: 8px;
                    background: rgba(127, 29, 29, 0.16);
                }

                .sy-sos-alert h2 {
                    margin: 0 0 15px;
                    color: #fca5a5;
                    font-size: 17px;
                    font-weight: 900;
                    letter-spacing: 0.5px;
                }

                .sy-sos-alert p {
                    color: #e2baba;
                    font-size: 11px;
                    line-height: 1.8;
                    overflow-wrap: anywhere;
                }

                .sy-sos-alert-message {
                    margin: 14px 0;
                    padding: 13px;
                    border: 1px solid rgba(248, 113, 113, 0.2);
                    border-radius: 5px;
                    background: rgba(127, 29, 29, 0.18);
                    color: #fca5a5;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .sy-sos-contact {
                    margin: 17px 0;
                    padding: 17px;
                    border: 1px solid #34445d;
                    border-radius: 6px;
                    background: #111a2d;
                }

                .sy-sos-contact h3 {
                    margin: 0 0 14px;
                    color: #e8eef7;
                    font-size: 12px;
                    font-weight: 800;
                }

                .sy-sos-contact p {
                    margin: 7px 0;
                    color: #a7b3c5;
                }

                .sy-sos-contact a,
                .sy-sos-map-link {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 37px;
                    margin-top: 10px;
                    padding: 0 13px;
                    border: 1px solid #18c58f;
                    border-radius: 5px;
                    background: rgba(24, 197, 143, 0.08);
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 800;
                    text-decoration: none;
                    transition: 0.2s ease;
                }

                .sy-sos-contact a:hover,
                .sy-sos-map-link:hover {
                    background: rgba(24, 197, 143, 0.16);
                }

                .sy-sos-dismiss {
                    min-height: 37px;
                    margin-top: 15px;
                    padding: 0 15px;
                    border: 1px solid #713b49;
                    border-radius: 5px;
                    background: transparent;
                    color: #fca5a5;
                    font-family: inherit;
                    font-size: 10px;
                    font-weight: 750;
                    cursor: pointer;
                }

                .sy-sos-dismiss:hover {
                    background: rgba(248, 113, 113, 0.08);
                }

                @media (max-width: 750px) {
                    .sy-tracking-page {
                        padding: 28px 15px 45px;
                    }

                    .sy-tracking-overview {
                        grid-template-columns: 1fr;
                    }

                    .sy-tracking-map {
                        height: 370px;
                    }
                }

                @media (max-width: 500px) {
                    .sy-tracking-header {
                        align-items: flex-start;
                        flex-direction: column;
                    }

                    .sy-tracking-coordinates {
                        grid-template-columns: 1fr;
                    }

                    .sy-tracking-panel {
                        padding: 17px 14px;
                    }

                    .sy-tracking-map {
                        height: 320px;
                    }

                    .sy-tracking-controls {
                        flex-direction: column;
                    }

                    .sy-tracking-button {
                        width: 100%;
                    }
                }
            `}</style>

            <div className="sy-tracking-container">

                <button
                    type="button"
                    className="sy-tracking-back"
                    onClick={() => navigate("/dashboard")}
                >
                    ← Back to Dashboard
                </button>

                {/* Page Header */}
                <header className="sy-tracking-header">

                    <div>
                        <div className="sy-tracking-eyebrow">
                            REAL-TIME JOURNEY MONITORING
                        </div>

                        <h1>Live Ride Tracking</h1>

                        <p>
                            Follow your SAHA YATRA journey with real-time
                            location updates.
                        </p>
                    </div>

                    <div className="sy-tracking-status-group">

                        <div className="sy-tracking-status-pill">
                            <span className={`sy-status-dot ${connected ? "online" : ""}`}></span>
                            {connected ? "Connected" : "Disconnected"}
                        </div>

                        <div className="sy-tracking-status-pill">
                            <span className={`sy-status-dot ${liveStatus}`}></span>
                            {statusLabel[liveStatus] || liveStatus}
                        </div>

                    </div>

                </header>

                {/* Overview */}
                <section className="sy-tracking-overview">

                    <div className="sy-tracking-overview-card">
                        <span>Your Role</span>
                        <strong>
                            {isDriver
                                ? "Driver"
                                : isPassenger
                                    ? "Passenger"
                                    : "Verifying..."}
                        </strong>
                    </div>

                    <div className="sy-tracking-overview-card">
                        <span>Connection</span>
                        <strong>
                            {connected && joined
                                ? "Ride Joined"
                                : connected
                                    ? "Joining Ride"
                                    : "Waiting for Server"}
                        </strong>
                    </div>

                    <div className="sy-tracking-overview-card">
                        <span>GPS Location</span>
                        <strong>
                            {location ? "Location Available" : "Waiting for Location"}
                        </strong>
                    </div>

                </section>

                {/* Driver Controls */}
                {isDriver && (
                    <section className="sy-tracking-panel">

                        <div className="sy-tracking-panel-heading">
                            <h2>Driver Controls</h2>
                            <span>RIDE MANAGEMENT</span>
                        </div>

                        <div className="sy-tracking-controls">

                            <button
                                onClick={startRide}
                                disabled={
                                    !connected ||
                                    !joined ||
                                    liveStatus === "live" ||
                                    liveStatus === "ended"
                                }
                                className="sy-tracking-button sy-tracking-start"
                            >
                                Start Ride
                            </button>

                            <button
                                onClick={endRide}
                                disabled={
                                    !connected ||
                                    !joined ||
                                    liveStatus !== "live"
                                }
                                className="sy-tracking-button sy-tracking-end"
                            >
                                End Ride
                            </button>

                        </div>

                    </section>
                )}

                {/* Passenger Information */}
                {isPassenger && (
                    <div className="sy-tracking-role-message">
                        You are travelling as a passenger. You can view the
                        driver's live location, but you cannot control tracking.
                    </div>
                )}

                {/* Incoming SOS Alert */}
                {sosAlert && (
                    <section className="sy-sos-alert">

                        <h2>EMERGENCY ALERT</h2>

                        <p>
                            <strong>
                                {sosAlert.senderRole === "driver"
                                    ? "Driver"
                                    : "Passenger"}{" "}
                                has sent an SOS alert.
                            </strong>
                        </p>

                        <div className="sy-sos-alert-message">
                            {sosAlert.message}
                        </div>

                        {/* Emergency Contact Details */}
                        <div className="sy-sos-contact">

                            <h3>Emergency Contact</h3>

                            {emergencyContact?.phone ? (
                                <>
                                    <p>
                                        <strong>Name:</strong>{" "}
                                        {emergencyContact.name || "Not provided"}
                                    </p>

                                    <p>
                                        <strong>Phone:</strong>{" "}
                                        {emergencyContact.phone}
                                    </p>

                                    {emergencyContact.relation && (
                                        <p>
                                            <strong>Relationship:</strong>{" "}
                                            {emergencyContact.relation}
                                        </p>
                                    )}

                                    <a
                                        href={`tel:${emergencyContact.phone.replace(/[^\d+]/g, "")}`}
                                    >
                                        Call Emergency Contact
                                    </a>
                                </>
                            ) : (
                                <p>
                                    No emergency contact has been saved by
                                    the person who sent this SOS alert.
                                </p>
                            )}

                        </div>

                        {/* Emergency Location */}
                        {sosAlert.location?.latitude !== null &&
                            sosAlert.location?.latitude !== undefined &&
                            sosAlert.location?.longitude !== null &&
                            sosAlert.location?.longitude !== undefined && (
                                <>
                                    <p>
                                        Latitude: {sosAlert.location.latitude}
                                    </p>

                                    <p>
                                        Longitude: {sosAlert.location.longitude}
                                    </p>

                                    <a
                                        className="sy-sos-map-link"
                                        href={`https://www.google.com/maps?q=${sosAlert.location.latitude},${sosAlert.location.longitude}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        View Emergency Location
                                    </a>
                                </>
                            )}

                        <p>
                            Time:{" "}
                            {sosAlert.createdAt
                                ? new Date(sosAlert.createdAt).toLocaleString()
                                : "Just now"}
                        </p>

                        <button
                            className="sy-sos-dismiss"
                            onClick={() => setSosAlert(null)}
                        >
                            Dismiss Alert
                        </button>

                    </section>
                )}

                {/* Emergency SOS Section */}
                {(isDriver || isPassenger) && (
                    <section className="sy-tracking-panel sy-sos-panel">

                        <div className="sy-tracking-panel-heading">
                            <h2>Emergency Assistance</h2>
                            <span>SAFETY FEATURE</span>
                        </div>

                        <p className="sy-sos-description">
                            If you need help during this ride, send an
                            emergency alert to the other ride participants.
                        </p>

                        <textarea
                            className="sy-sos-textarea"
                            value={sosMessage}
                            onChange={(e) => setSosMessage(e.target.value)}
                            placeholder="Describe your emergency (optional)..."
                            maxLength={300}
                            disabled={
                                liveStatus !== "live" ||
                                sendingSOS
                            }
                        />

                        <button
                            className="sy-sos-button"
                            onClick={sendSOS}
                            disabled={
                                !connected ||
                                !joined ||
                                liveStatus !== "live" ||
                                sendingSOS
                            }
                        >
                            {sendingSOS
                                ? "Sending Emergency Alert..."
                                : "Send Emergency SOS"}
                        </button>

                        {liveStatus !== "live" && (
                            <p className="sy-sos-disabled">
                                SOS will be available after the driver starts the ride.
                            </p>
                        )}

                    </section>
                )}

                {/* Status Message */}
                <div className="sy-tracking-status-message">
                    {message}
                </div>

                {/* Map */}
                <section className="sy-tracking-map-panel">

                    <div className="sy-tracking-map-heading">
                        <h2>Live Location Map</h2>

                        <span>
                            {location ? "LOCATION RECEIVED" : "WAITING FOR GPS"}
                        </span>
                    </div>

                    <div className="sy-tracking-map">

                        <MapContainer
                            center={
                                location
                                    ? [
                                        location.latitude,
                                        location.longitude
                                    ]
                                    : [23.2599, 77.4126]
                            }
                            zoom={13}
                            scrollWheelZoom={true}
                            className="leaflet-map"
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            <MapUpdater location={location} />

                            {location && (
                                <Marker
                                    position={[
                                        location.latitude,
                                        location.longitude
                                    ]}
                                >
                                    <Popup>
                                        Driver's Current Location
                                    </Popup>
                                </Marker>
                            )}

                        </MapContainer>

                    </div>

                </section>

                {/* Location Information */}
                <section className="sy-tracking-location-card">

                    <h3>Driver's Current Location</h3>

                    {location ? (
                        <div className="sy-tracking-coordinates">

                            <div className="sy-tracking-coordinate">
                                <span>Latitude</span>
                                <strong>
                                    {location.latitude.toFixed(6)}
                                </strong>
                            </div>

                            <div className="sy-tracking-coordinate">
                                <span>Longitude</span>
                                <strong>
                                    {location.longitude.toFixed(6)}
                                </strong>
                            </div>

                        </div>
                    ) : (
                        <p className="sy-tracking-no-location">
                            Waiting for driver's location...
                        </p>
                    )}

                </section>

            </div>

        </main>
    );
}

export default LiveTracking;