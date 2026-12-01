const rateLimit = require("express-rate-limit");

// ==========================================
// LOGIN RATE LIMITER
// ==========================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    }
});

// ==========================================
// REGISTRATION RATE LIMITER
// ==========================================

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration attempts. Please try again after an hour."
    }
});

// ==========================================
// OTP VERIFICATION RATE LIMITER
// ==========================================

const otpVerificationLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many OTP verification attempts. Please try again after 10 minutes."
    }
});

// ==========================================
// OTP RESEND RATE LIMITER
// ==========================================

const otpResendLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many OTP resend requests. Please try again later."
    }
});

module.exports = {
    loginLimiter,
    registerLimiter,
    otpVerificationLimiter,
    otpResendLimiter
};