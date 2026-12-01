const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    verifyCollegeEmail,
    resendCollegeEmailOtp,
    getDriverProfile,
    getEmergencyContact,
    updateEmergencyContact
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

// Rate limiting middleware
const {
    loginLimiter,
    registerLimiter,
    otpVerificationLimiter,
    otpResendLimiter
} = require("../middleware/rateLimiter");

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

// Register
router.post("/register", registerLimiter, registerUser);

// Verify college email OTP
router.post("/verify-email", otpVerificationLimiter, verifyCollegeEmail);

// Resend college email OTP
router.post("/resend-otp", otpResendLimiter, resendCollegeEmailOtp);

// Login
router.post("/login", loginLimiter, loginUser);

// ==========================================
// USER PROFILE ROUTES
// ==========================================

// Public driver profile
router.get("/profile/:userId", getDriverProfile);

// Get logged-in user's emergency contact
router.get(
    "/emergency-contact",
    authMiddleware,
    getEmergencyContact
);

// Save or update logged-in user's emergency contact
router.put(
    "/emergency-contact",
    authMiddleware,
    updateEmergencyContact
);

module.exports = router;