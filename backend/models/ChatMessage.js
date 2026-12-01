const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema(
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

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000
        },

        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
            ref: "User"
            }
        ]
    },
    {
        timestamps: true
    }
);

// Index for loading ride messages in chronological order
chatMessageSchema.index({
    ride: 1,
    createdAt: 1
});

// Index for unread message queries
chatMessageSchema.index({
    ride: 1,
    sender: 1,
    readBy: 1
});

module.exports = mongoose.model("ChatMessage", chatMessageSchema);