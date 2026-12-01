const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    fullName: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    enrollmentNumber: {
        type: String,
        required: function () {
            return this.role === "student";
        },
        trim: true
    },

    phone: {
        type: String,
        required: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ["student", "faculty", "admin"],
        default: "student"
    },

    // Profile Picture
    profilePicture: {
        type: String,
        default: ""
    },

    // College Email Verification
    collegeEmailVerified: {
        type: Boolean,
        default: false
    },

    emailVerificationOtp: {
        type: String,
        default: null
    },

    emailVerificationOtpExpires: {
        type: Date,
        default: null
    },

    // Emergency Contact Details
    emergencyContactName: {
        type: String,
        trim: true,
        default: ""
    },

    emergencyContactPhone: {
        type: String,
        trim: true,
        default: ""
    },

    emergencyContactRelation: {
        type: String,
        trim: true,
        default: ""
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("User", userSchema);