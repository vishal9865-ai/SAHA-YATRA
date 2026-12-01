const Review = require("../models/Review");
const Booking = require("../models/Booking");
const Ride = require("../models/Ride");

// =====================================
// 1. SUBMIT A DRIVER REVIEW
// =====================================

exports.createReview = async (req, res) => {
    try {
        const { rideId, rating, comment } = req.body;
        const passengerId = req.user.id;

        // Validate input
        if (
            !rideId ||
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {
            return res.status(400).json({
                message: "Please provide a valid ride ID and rating between 1 and 5"
            });
        }

        // Validate comment
        if (
            comment !== undefined &&
            typeof comment !== "string"
        ) {
            return res.status(400).json({
                message: "Review comment must be text"
            });
        }

        if (comment && comment.length > 500) {
            return res.status(400).json({
                message: "Review comment cannot exceed 500 characters"
            });
        }

        // Find ride
        const ride = await Ride.findById(rideId);

        if (!ride) {
            return res.status(404).json({
                message: "Ride not found"
            });
        }

        // Only completed rides can be reviewed
        if (ride.status !== "completed") {
            return res.status(400).json({
                message: "You can review only completed rides"
            });
        }

        // Verify completed booking
        const booking = await Booking.findOne({
            ride: rideId,
            passenger: passengerId,
            status: "completed"
        });

        if (!booking) {
            return res.status(403).json({
                message: "Only passengers with completed bookings can review this ride"
            });
        }

        // Prevent driver from reviewing own ride
        if (ride.driver.toString() === passengerId) {
            return res.status(403).json({
                message: "You cannot review your own ride"
            });
        }

        // Create review
        const review = await Review.create({
            ride: rideId,
            reviewer: passengerId,
            driver: ride.driver,
            rating,
            comment: comment?.trim() || ""
        });

        return res.status(201).json({
            message: "Review submitted successfully",
            review
        });

    } catch (error) {
        // Duplicate review
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You have already reviewed this ride"
            });
        }

        console.error("Create Review Error:", error);

        return res.status(500).json({
            message: "Failed to submit review"
        });
    }
};


// =====================================
// 2. GET REVIEWS FOR A DRIVER
// =====================================

exports.getDriverReviews = async (req, res) => {
    try {
        const { driverId } = req.params;

        const reviews = await Review.find({
            driver: driverId
        })
            .populate("reviewer", "fullName")
            .populate("ride", "pickup destination departureDate")
            .sort({ createdAt: -1 });

        // Calculate average rating
        const totalReviews = reviews.length;

        const totalRating = reviews.reduce(
            (total, review) => total + review.rating,
            0
        );

        const averageRating = totalReviews > 0
            ? Number((totalRating / totalReviews).toFixed(1))
            : 0;

        return res.status(200).json({
            message: "Driver reviews fetched successfully",
            driverId,
            totalReviews,
            averageRating,
            reviews
        });

    } catch (error) {
        console.error("Get Driver Reviews Error:", error);

        return res.status(500).json({
            message: "Failed to fetch driver reviews"
        });
    }
};


// =====================================
// 3. GET REVIEWS SUBMITTED BY LOGGED-IN USER
// =====================================

exports.getMyReviews = async (req, res) => {
    try {
        const passengerId = req.user.id;

        const reviews = await Review.find({
            reviewer: passengerId
        })
            .populate("ride", "pickup destination departureDate status")
            .populate("driver", "fullName")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Your reviews fetched successfully",
            totalReviews: reviews.length,
            reviews
        });

    } catch (error) {
        console.error("Get My Reviews Error:", error);

        return res.status(500).json({
            message: "Failed to fetch your reviews"
        });
    }
};