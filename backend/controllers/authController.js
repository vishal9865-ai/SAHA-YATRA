
const User = require("../models/User");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const { sendVerificationEmail } = require("../config/email");

const OTP_VALIDITY = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN = 60 * 1000;

const hashOtp = (otp) => {
    return crypto
        .createHash("sha256")
        .update(otp)
        .digest("hex");
};

// ==========================================
// REGISTER USER
// ==========================================

exports.registerUser = async (req, res) => {
    try {
        const {
            fullName,
            email,
            enrollmentNumber,
            phone,
            password,
            confirmPassword,
            role
        } = req.body;

        if (
            !fullName ||
            !email ||
            !phone ||
            !password ||
            !confirmPassword ||
            !role
        ) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@oriental\.ac\.in$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please use your official @oriental.ac.in college email"
            });
        }

        if (!["student", "faculty"].includes(role)) {
            return res.status(400).json({
                message: "Invalid user role"
            });
        }

        if (role === "student" && !enrollmentNumber?.trim()) {
            return res.status(400).json({
                message: "Enrollment number is required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match"
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const otp = crypto.randomInt(100000, 1000000).toString();

        const user = await User.create({
            fullName: fullName.trim(),
            email: normalizedEmail,
            enrollmentNumber:
                role === "student"
                    ? enrollmentNumber.trim()
                    : undefined,
            phone: phone.trim(),
            password: hashedPassword,
            role,
            collegeEmailVerified: false,
            emailVerificationOtp: hashOtp(otp),
            emailVerificationOtpExpires: new Date(
                Date.now() + OTP_VALIDITY
            )
        });

        try {
            await sendVerificationEmail(normalizedEmail, otp);
        } catch (emailError) {
            console.error("Verification Email Error:", emailError);

            await User.findByIdAndDelete(user._id);

            return res.status(500).json({
                message: "Unable to send verification email. Please try again."
            });
        }

        return res.status(201).json({
            message: "Registration successful. Please check your college email for the verification OTP.",
            userId: user._id
        });

    } catch (error) {
        console.error("Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        return res.status(500).json({
            message: "Server error during registration"
        });
    }
};


// ==========================================
// VERIFY COLLEGE EMAIL
// ==========================================

exports.verifyCollegeEmail = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and OTP are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@oriental\.ac\.in$/.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Invalid college email"
            });
        }

        if (!/^\d{6}$/.test(otp.toString())) {
            return res.status(400).json({
                message: "Please enter a valid 6-digit OTP"
            });
        }

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found. Please register first."
            });
        }

        if (user.collegeEmailVerified) {
            return res.status(200).json({
                message: "College email is already verified"
            });
        }

        if (
            !user.emailVerificationOtp ||
            !user.emailVerificationOtpExpires ||
            user.emailVerificationOtpExpires < new Date()
        ) {
            return res.status(400).json({
                message: "OTP has expired. Please request a new OTP."
            });
        }

        const hashedOtp = hashOtp(otp.toString());

        const storedOtpBuffer = Buffer.from(
            user.emailVerificationOtp,
            "hex"
        );

        const submittedOtpBuffer = Buffer.from(
            hashedOtp,
            "hex"
        );

        if (
            storedOtpBuffer.length !== submittedOtpBuffer.length ||
            !crypto.timingSafeEqual(
                storedOtpBuffer,
                submittedOtpBuffer
            )
        ) {
            return res.status(400).json({
                message: "Incorrect OTP"
            });
        }

        user.collegeEmailVerified = true;
        user.emailVerificationOtp = null;
        user.emailVerificationOtpExpires = null;

        await user.save();

        return res.status(200).json({
            message: "College email verified successfully. You can now log in."
        });

    } catch (error) {
        console.error("Email Verification Error:", error);

        return res.status(500).json({
            message: "Server error during email verification"
        });
    }
};


// ==========================================
// RESEND COLLEGE EMAIL OTP
// ==========================================

exports.resendCollegeEmailOtp = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@oriental\.ac\.in$/.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please use your official @oriental.ac.in college email"
            });
        }

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(404).json({
                message: "Account not found. Please register first."
            });
        }

        if (user.collegeEmailVerified) {
            return res.status(400).json({
                message: "Your college email is already verified."
            });
        }

        // Calculate when the previous OTP was sent.
        // OTP expiry is always 10 minutes after generation.
        if (user.emailVerificationOtpExpires) {
            const lastSentAt =
                user.emailVerificationOtpExpires.getTime() -
                OTP_VALIDITY;

            const remainingCooldown =
                lastSentAt +
                OTP_RESEND_COOLDOWN -
                Date.now();

            if (remainingCooldown > 0) {
                return res.status(429).json({
                    message: "Please wait before requesting another OTP.",
                    retryAfterSeconds: Math.ceil(
                        remainingCooldown / 1000
                    )
                });
            }
        }

        const otp = crypto.randomInt(100000, 1000000).toString();

        const previousOtp = user.emailVerificationOtp;
        const previousExpiry = user.emailVerificationOtpExpires;

        user.emailVerificationOtp = hashOtp(otp);
        user.emailVerificationOtpExpires = new Date(
            Date.now() + OTP_VALIDITY
        );

        await user.save();

        try {
            await sendVerificationEmail(normalizedEmail, otp);
        } catch (emailError) {
            console.error("Resend Verification Email Error:", emailError);

            // Restore previous OTP if email delivery fails.
            user.emailVerificationOtp = previousOtp;
            user.emailVerificationOtpExpires = previousExpiry;

            await user.save();

            return res.status(500).json({
                message: "Unable to resend verification email. Please try again."
            });
        }

        return res.status(200).json({
            message: "A new verification OTP has been sent to your college email.",
            expiresInMinutes: 10,
            resendCooldownSeconds: 60
        });

    } catch (error) {
        console.error("Resend OTP Error:", error);

        return res.status(500).json({
            message: "Server error while resending OTP"
        });
    }
};


// ==========================================
// LOGIN USER
// ==========================================

exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (!user.password) {
            return res.status(500).json({
                message: "Account password data is invalid"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (!user.collegeEmailVerified) {
            return res.status(403).json({
                message: "Please verify your college email before logging in."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Server authentication configuration error"
            });
        }

        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                role: user.role,
                collegeEmailVerified: user.collegeEmailVerified
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            message: "Server error during login"
        });
    }
};


// ==========================================
// GET PUBLIC DRIVER PROFILE
// ==========================================

exports.getDriverProfile = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid driver ID"
            });
        }

        const user = await User.findById(userId).select(
            "fullName role createdAt"
        );

        if (!user) {
            return res.status(404).json({
                message: "Driver profile not found"
            });
        }

        return res.status(200).json({
            message: "Driver profile fetched successfully",
            driver: {
                id: user._id,
                fullName: user.fullName,
                role: user.role,
                joinedAt: user.createdAt
            }
        });

    } catch (error) {
        console.error("Driver Profile Error:", error);

        return res.status(500).json({
            message: "Unable to fetch driver profile"
        });
    }
};


// ==========================================
// GET MY EMERGENCY CONTACT
// ==========================================

exports.getEmergencyContact = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select(
            "emergencyContactName emergencyContactPhone emergencyContactRelation"
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "Emergency contact fetched successfully",
            emergencyContact: {
                name: user.emergencyContactName,
                phone: user.emergencyContactPhone,
                relation: user.emergencyContactRelation
            }
        });

    } catch (error) {
        console.error("Get Emergency Contact Error:", error);

        return res.status(500).json({
            message: "Unable to fetch emergency contact"
        });
    }
};


// ==========================================
// SAVE OR UPDATE EMERGENCY CONTACT
// ==========================================

exports.updateEmergencyContact = async (req, res) => {
    try {
        const {
            emergencyContactName,
            emergencyContactPhone,
            emergencyContactRelation
        } = req.body;

        if (
            !emergencyContactName?.trim() ||
            !emergencyContactPhone?.trim()
        ) {
            return res.status(400).json({
                message: "Emergency contact name and phone are required"
            });
        }

        const phone = emergencyContactPhone.trim();

        const phoneRegex = /^\+?[0-9\s()-]{7,20}$/;

        const digitCount = phone.replace(/\D/g, "").length;

        if (!phoneRegex.test(phone) || digitCount < 7 || digitCount > 15) {
            return res.status(400).json({
                message: "Please enter a valid emergency contact phone number"
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                emergencyContactName: emergencyContactName.trim(),
                emergencyContactPhone: phone,
                emergencyContactRelation:
                    emergencyContactRelation?.trim() || ""
            },
            {
                new: true,
                runValidators: true
            }
        ).select(
            "emergencyContactName emergencyContactPhone emergencyContactRelation"
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "Emergency contact saved successfully",
            emergencyContact: {
                name: user.emergencyContactName,
                phone: user.emergencyContactPhone,
                relation: user.emergencyContactRelation
            }
        });

    } catch (error) {
        console.error("Update Emergency Contact Error:", error);

        return res.status(500).json({
            message: "Unable to save emergency contact"
        });
    }
};
