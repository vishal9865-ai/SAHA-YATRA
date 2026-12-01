import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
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
import "./liveTracking.css";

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

                    // Show the alert to the sender as well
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
                // Send SOS even if GPS permission is unavailable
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

    return (
        <div className="live-tracking-page">

            <div className="tracking-header">
                <h1>Live Ride Tracking</h1>

                <p>
                    Track your SAHA YATRA ride in real time.
                </p>

                <div className="tracking-status">
                    <span className={connected ? "online" : "offline"}>
                        {connected ? "Connected" : "Disconnected"}
                    </span>

                    <span className="status-text">
                        Tracking: {liveStatus}
                    </span>
                </div>

                <p>
                    Your role:{" "}
                    <strong>
                        {isDriver
                            ? "Driver"
                            : isPassenger
                                ? "Passenger"
                                : "Verifying..."}
                    </strong>
                </p>
            </div>

            {/* Driver Controls */}
            {isDriver && (
                <div className="tracking-controls">
                    <button
                        onClick={startRide}
                        disabled={
                            !connected ||
                            !joined ||
                            liveStatus === "live" ||
                            liveStatus === "ended"
                        }
                        className="start-tracking-btn"
                    >
                        🚗 Start Ride
                    </button>

                    <button
                        onClick={endRide}
                        disabled={
                            !connected ||
                            !joined ||
                            liveStatus !== "live"
                        }
                        className="end-tracking-btn"
                    >
                        🛑 End Ride
                    </button>
                </div>
            )}

            {/* Passenger Information */}
            {isPassenger && (
                <div className="tracking-message">
                    You are a passenger. You can view the driver's
                    location but cannot control tracking.
                </div>
            )}

            {/* Emergency SOS Section */}
            {(isDriver || isPassenger) && (
                <div className="sos-section">
                    <h2>🚨 Emergency Assistance</h2>

                    <p>
                        If you need help during this ride, send an
                        emergency alert to the other ride participants.
                    </p>

                    <textarea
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
                        className="sos-button"
                        onClick={sendSOS}
                        disabled={
                            !connected ||
                            !joined ||
                            liveStatus !== "live" ||
                            sendingSOS
                        }
                    >
                        {sendingSOS
                            ? "Sending SOS..."
                            : "🚨 SEND EMERGENCY SOS"}
                    </button>

                    {liveStatus !== "live" && (
                        <p className="sos-disabled-message">
                            SOS will be available after the driver starts the ride.
                        </p>
                    )}
                </div>
            )}

            {/* Incoming SOS Alert */}
            {sosAlert && (
                <div className="sos-alert">
                    <h2>🚨 EMERGENCY ALERT</h2>

                    <p>
                        <strong>
                            {sosAlert.senderRole === "driver"
                                ? "Driver"
                                : "Passenger"}{" "}
                            has sent an SOS alert!
                        </strong>
                    </p>

                    <p>{sosAlert.message}</p>

                    {/* Emergency Contact Details */}
                    <div
                        style={{
                            margin: "15px 0",
                            padding: "15px",
                            border: "1px solid #f1a5a5",
                            borderRadius: "10px",
                            backgroundColor: "#fff5f5"
                        }}
                    >
                        <h3>📞 Emergency Contact</h3>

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
                                    style={{
                                        display: "inline-block",
                                        marginTop: "8px",
                                        padding: "10px 18px",
                                        backgroundColor: "#15803d",
                                        color: "#ffffff",
                                        borderRadius: "6px",
                                        textDecoration: "none",
                                        fontWeight: "bold"
                                    }}
                                >
                                    📞 Call Emergency Contact
                                </a>
                            </>
                        ) : (
                            <p>
                                No emergency contact has been saved by the
                                person who sent this SOS alert.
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
                                    Latitude:{" "}
                                    {sosAlert.location.latitude}
                                </p>

                                <p>
                                    Longitude:{" "}
                                    {sosAlert.location.longitude}
                                </p>

                                <a
                                    href={`https://www.google.com/maps?q=${sosAlert.location.latitude},${sosAlert.location.longitude}`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    📍 View Emergency Location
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
                        onClick={() => setSosAlert(null)}
                    >
                        Dismiss Alert
                    </button>
                </div>
            )}

            {/* Status Message */}
            <div className="tracking-message">
                {message}
            </div>

            {/* Map */}
            <div className="tracking-map">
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

            {/* Location Information */}
            <div className="location-information">
                <h3>Driver's Current Location</h3>

                {location ? (
                    <>
                        <p>
                            Latitude: {location.latitude.toFixed(6)}
                        </p>

                        <p>
                            Longitude: {location.longitude.toFixed(6)}
                        </p>
                    </>
                ) : (
                    <p>Waiting for driver's location...</p>
                )}
            </div>

        </div>
    );
}

export default LiveTracking;