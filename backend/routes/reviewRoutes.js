const express = require("express");
const router = express.Router();

const {
    createReview,
    getDriverReviews,
    getMyReviews
} = require("../controllers/reviewController");

const authMiddleware = require("../middleware/authMiddleware");

// Submit a review
router.post("/", authMiddleware, createReview);

// Get reviews submitted by logged-in user
router.get("/my-reviews", authMiddleware, getMyReviews);

// Get all reviews for a particular driver
router.get("/driver/:driverId", getDriverReviews);

module.exports = router;