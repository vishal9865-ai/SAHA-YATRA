const mongoose = require("mongoose");

const rideSchema = new mongoose.Schema(
    {
        driver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        pickup: {
            type: String,
            required: true,
            trim: true
        },

        destination: {
            type: String,
            required: true,
            trim: true
        },

        // Pickup coordinates for HGTC-RM matching
        pickupLatitude: {
            type: Number,
            default: null
        },

        pickupLongitude: {
            type: Number,
            default: null
        },

        // Destination coordinates for HGTC-RM matching
        destinationLatitude: {
            type: Number,
            default: null
        },

        destinationLongitude: {
            type: Number,
            default: null
        },

        departureDate: {
            type: Date,
            required: true
        },

        availableSeats: {
            type: Number,
            required: true,
            min: 0,
            max: 7
        },

        vehicle: {
            type: String,
            required: true
        },

        farePerSeat: {
            type: Number,
            required: true,
            min: 0
        },

        individualTravelCost: {
            type: Number,
            required: true,
            min: 0
        },

        liveStatus: {
            type: String,
            enum: ["inactive", "live", "ended"],
            default: "inactive"
        },

        currentLocation: {
            latitude: {
                type: Number,
                default: null
            },
            longitude: {
                type: Number,
                default: null
            },
            updatedAt: {
                type: Date,
                default: null
            }
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        status: {
            type: String,
            enum: ["available", "full", "completed", "cancelled"],
            default: "available"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Ride", rideSchema);