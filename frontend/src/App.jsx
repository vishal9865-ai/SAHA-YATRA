import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import Navbar from "./components/navbar";
import Footer from "./components/footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/home";
import Login from "./pages/login";
import Register from "./pages/register";
import Dashboard from "./pages/dashboard";
import OfferRide from "./pages/offerRide";
import FindRide from "./pages/findRide";
import MyBookings from "./pages/myBookings";
import MyRides from "./pages/myRide";
import LiveTracking from "./pages/liveTracking";
import DriverProfile from "./pages/driverProfile";
import EmergencyContact from "./pages/EmergencyContact";
import RideChat from "./pages/rideChat";
import Profile from "./pages/profile";

import AdminDashboard from "./pages/adminDashboard";
import About from "./pages/about";

import "./App.css";

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Navbar />

                <Routes>
                    <Route path="/" element={<Home />} />

                    <Route path="/about" element={<About />} />

                    <Route path="/login" element={<Login />} />

                    <Route path="/register" element={<Register />} />

                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/offer-ride"
                        element={
                            <ProtectedRoute>
                                <OfferRide />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/find-ride"
                        element={
                            <ProtectedRoute>
                                <FindRide />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/my-bookings"
                        element={
                            <ProtectedRoute>
                                <MyBookings />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/my-rides"
                        element={
                            <ProtectedRoute>
                                <MyRides />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/live-tracking/:rideId"
                        element={
                            <ProtectedRoute>
                                <LiveTracking />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/chat/:rideId"
                        element={
                            <ProtectedRoute>
                                <RideChat />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/driver/:driverId"
                        element={
                            <ProtectedRoute>
                                <DriverProfile />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/emergency-contact"
                        element={
                            <ProtectedRoute>
                                <EmergencyContact />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/profile"
                        element={
                            <ProtectedRoute>
                                <Profile />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute allowedRoles={["admin"]}>
                                <AdminDashboard />
                            </ProtectedRoute>
                        }
                    />
                </Routes>

                <Footer />
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;