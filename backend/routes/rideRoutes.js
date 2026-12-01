const express = require("express");
const router = express.Router();

const {
    publishRide,
    getAllRides,
    getMyRides,
    cancelRide,
    completeRide
} = require("../controllers/rideController");

const {
    findMatchingRides
} = require("../controllers/rideMatchingController");

const authMiddleware = require("../middleware/authMiddleware");

// =====================================
// HGTC-RM MATCHING
// =====================================

// Find and rank rides using HGTC-RM
router.post(
    "/match",
    authMiddleware,
    findMatchingRides
);

// =====================================
// EXISTING RIDE ROUTES
// =====================================

// Publish a ride
router.post("/publish", authMiddleware, publishRide);

// Get all available rides
router.get("/", getAllRides);

// Get rides published by logged-in user
router.get("/my-rides", authMiddleware, getMyRides);

// Cancel a published ride
router.patch("/cancel/:rideId", authMiddleware, cancelRide);

// Complete a published ride
router.patch("/complete/:rideId", authMiddleware, completeRide);

module.exports = router;