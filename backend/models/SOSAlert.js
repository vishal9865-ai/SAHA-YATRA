const mongoose = require("mongoose");

const sosAlertSchema = new mongoose.Schema(
    {
        ride: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Ride",
            required: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        senderRole: {
            type: String,
            enum: ["driver", "passenger"],
            required: true
        },

        message: {
            type: String,
            trim: true,
            default: "Emergency! I need help."
        },

        location: {
            latitude: {
                type: Number,
                default: null
            },
            longitude: {
                type: Number,
                default: null
            }
        },

        status: {
            type: String,
            enum: ["active", "resolved"],
            default: "active"
        }
    },
    {
        timestamps: true
    }
);

sosAlertSchema.index({
    ride: 1,
    createdAt: -1
});

module.exports = mongoose.model("SOSAlert", sosAlertSchema);