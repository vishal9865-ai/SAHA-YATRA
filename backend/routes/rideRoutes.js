const express = require("express");
const router = express.Router();

const {
    publishRide,
    getAllRides,
    getMyRides,
    cancelRide,
    completeRide
} = require("../controllers/rideController");

// Existing HGTC-RM matching controller
const {
    findMatchingRides
} = require("../controllers/rideMatchingController");

// New Smart Matching controller
const {
    findSmartMatchingRides
} = require("../controllers/smartRideMatchingController");

const authMiddleware = require("../middleware/authMiddleware");

// =====================================
// HGTC-RM MATCHING
// =====================================

router.post("/match", authMiddleware, findMatchingRides);

// =====================================
// AI SMART RIDE MATCHING
// =====================================

router.post(
    "/smart-match",
    authMiddleware,
    findSmartMatchingRides
);

// =====================================
// EXISTING RIDE ROUTES
// =====================================

router.post("/publish", authMiddleware, publishRide);

router.get("/", getAllRides);

router.get("/my-rides", authMiddleware, getMyRides);

router.patch("/cancel/:rideId", authMiddleware, cancelRide);

router.patch("/complete/:rideId", authMiddleware, completeRide);

module.exports = router;