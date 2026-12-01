const express = require("express");
const router = express.Router();

const {
    bookRide,
    verifyPayment,
    failPayment,
    getMyBookings,
    cancelBooking,
    getRidePassengers,
    getMySavings
} = require("../controllers/bookingController");

const authMiddleware = require("../middleware/authMiddleware");

// Create Razorpay order and reserve seats
router.post("/book", authMiddleware, bookRide);

// Verify successful Razorpay payment
router.post("/verify-payment", authMiddleware, verifyPayment);

// Handle failed or cancelled Razorpay payment
router.post("/payment-failed", authMiddleware, failPayment);

// Get passenger's bookings
router.get("/my-bookings", authMiddleware, getMyBookings);

// Cancel a confirmed booking
router.patch("/cancel/:bookingId", authMiddleware, cancelBooking);

// Get passengers for a driver's ride
router.get("/ride-passengers/:rideId", authMiddleware, getRidePassengers);

// Get passenger's total savings
router.get("/my-savings", authMiddleware, getMySavings);

module.exports = router;