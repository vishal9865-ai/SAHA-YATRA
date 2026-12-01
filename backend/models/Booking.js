const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        ride: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Ride",
            required: true
        },

        passenger: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        seatsBooked: {
            type: Number,
            required: true,
            min: 1
        },

        totalFare: {
            type: Number,
            required: true,
            min: 0
        },

        status: {
            type: String,
            enum: ["pending", "confirmed", "cancelled", "completed"],
            default: "pending"
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "refunded"],
            default: "pending"
        },

        paymentMethod: {
            type: String,
            default: "razorpay"
        },

        razorpayOrderId: {
            type: String,
            default: null
        },

        razorpayPaymentId: {
            type: String,
            default: null
        },

        paymentAmount: {
            type: Number,
            min: 0,
            default: 0
        },

        paidAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({ passenger: 1, createdAt: -1 });
bookingSchema.index({ razorpayOrderId: 1 });
bookingSchema.index({ razorpayPaymentId: 1 });

module.exports = mongoose.model("Booking", bookingSchema);