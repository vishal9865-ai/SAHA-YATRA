const User = require("../models/User");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

// =====================================
// HELPER FUNCTIONS
// =====================================

const getProfileData = (user) => ({
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    enrollmentNumber: user.enrollmentNumber || "",
    role: user.role,
    collegeEmailVerified: user.collegeEmailVerified,
    profilePicture: user.profilePicture || "",
    emergencyContactName: user.emergencyContactName,
    emergencyContactPhone: user.emergencyContactPhone,
    emergencyContactRelation: user.emergencyContactRelation,
    createdAt: user.createdAt
});

const deleteProfilePictureFile = (picturePath) => {
    if (
        !picturePath ||
        !picturePath.startsWith("/uploads/profilePictures/")
    ) {
        return;
    }

    const filename = path.basename(picturePath);
    const filePath = path.join(
        __dirname,
        "../uploads/profilePictures",
        filename
    );

    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
};


// =====================================
// GET LOGGED-IN USER PROFILE
// =====================================

exports.getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "Profile fetched successfully",
            user: getProfileData(user)
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        return res.status(500).json({
            message: "Unable to fetch profile"
        });
    }
};


// =====================================
// UPDATE USER PROFILE
// =====================================

exports.updateMyProfile = async (req, res) => {
    try {
        const {
            fullName,
            phone,
            enrollmentNumber,
            emergencyContactName,
            emergencyContactPhone,
            emergencyContactRelation
        } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (fullName !== undefined) {
            if (!fullName.trim()) {
                return res.status(400).json({
                    message: "Full name cannot be empty"
                });
            }

            user.fullName = fullName.trim();
        }

        if (phone !== undefined) {
            const cleanedPhone = phone.trim();
            const phoneRegex = /^\+?[0-9\s()-]{7,20}$/;
            const digitCount = cleanedPhone.replace(/\D/g, "").length;

            if (
                !phoneRegex.test(cleanedPhone) ||
                digitCount < 7 ||
                digitCount > 15
            ) {
                return res.status(400).json({
                    message: "Please enter a valid phone number"
                });
            }

            user.phone = cleanedPhone;
        }

        if (enrollmentNumber !== undefined) {
            const cleanedEnrollment = enrollmentNumber.trim();

            if (user.role === "student" && !cleanedEnrollment) {
                return res.status(400).json({
                    message: "Enrollment number is required"
                });
            }

            user.enrollmentNumber = cleanedEnrollment;
        }

        if (emergencyContactName !== undefined) {
            user.emergencyContactName = emergencyContactName.trim();
        }

        if (emergencyContactPhone !== undefined) {
            const cleanedEmergencyPhone = emergencyContactPhone.trim();

            if (cleanedEmergencyPhone) {
                const phoneRegex = /^\+?[0-9\s()-]{7,20}$/;
                const digitCount = cleanedEmergencyPhone.replace(/\D/g, "").length;

                if (
                    !phoneRegex.test(cleanedEmergencyPhone) ||
                    digitCount < 7 ||
                    digitCount > 15
                ) {
                    return res.status(400).json({
                        message: "Please enter a valid emergency contact phone number"
                    });
                }
            }

            user.emergencyContactPhone = cleanedEmergencyPhone;
        }

        if (emergencyContactRelation !== undefined) {
            user.emergencyContactRelation = emergencyContactRelation.trim();
        }

        await user.save();

        return res.status(200).json({
            message: "Profile updated successfully",
            user: getProfileData(user)
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        return res.status(500).json({
            message: "Unable to update profile"
        });
    }
};


// =====================================
// UPLOAD / REPLACE PROFILE PICTURE
// =====================================

exports.uploadProfilePicture = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Please select a profile picture"
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            // Remove uploaded file if the user does not exist
            deleteProfilePictureFile(
                `/uploads/profilePictures/${req.file.filename}`
            );

            return res.status(404).json({
                message: "User not found"
            });
        }

        const oldPicture = user.profilePicture || "";

        user.profilePicture =
            `/uploads/profilePictures/${req.file.filename}`;

        await user.save();

        // Delete the previous picture after saving the new one
        if (oldPicture && oldPicture !== user.profilePicture) {
            try {
                deleteProfilePictureFile(oldPicture);
            } catch (fileError) {
                console.error(
                    "Old Profile Picture Delete Error:",
                    fileError
                );
            }
        }

        return res.status(200).json({
            message: "Profile picture uploaded successfully",
            user: getProfileData(user)
        });

    } catch (error) {
        console.error("Upload Profile Picture Error:", error);

        // Clean up the newly uploaded file if saving failed
        if (req.file) {
            try {
                deleteProfilePictureFile(
                    `/uploads/profilePictures/${req.file.filename}`
                );
            } catch (fileError) {
                console.error("Uploaded File Cleanup Error:", fileError);
            }
        }

        return res.status(500).json({
            message: "Unable to upload profile picture"
        });
    }
};


// =====================================
// REMOVE PROFILE PICTURE
// =====================================

exports.deleteProfilePicture = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (!user.profilePicture) {
            return res.status(400).json({
                message: "No profile picture to remove"
            });
        }

        const oldPicture = user.profilePicture;

        user.profilePicture = "";

        await user.save();

        try {
            deleteProfilePictureFile(oldPicture);
        } catch (fileError) {
            console.error("Delete Profile Picture File Error:", fileError);
        }

        return res.status(200).json({
            message: "Profile picture removed successfully",
            user: getProfileData(user)
        });

    } catch (error) {
        console.error("Delete Profile Picture Error:", error);

        return res.status(500).json({
            message: "Unable to remove profile picture"
        });
    }
};


// =====================================
// CHANGE USER PASSWORD
// =====================================

exports.changePassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                message: "Please fill all password fields"
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: "New password must contain at least 8 characters"
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "New passwords do not match"
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: "Current password is incorrect"
            });
        }

        const isSamePassword = await bcrypt.compare(
            newPassword,
            user.password
        );

        if (isSamePassword) {
            return res.status(400).json({
                message: "New password must be different from current password"
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);

        await user.save();

        return res.status(200).json({
            message: "Password changed successfully. Please log in again."
        });

    } catch (error) {
        console.error("Change Password Error:", error);

        return res.status(500).json({
            message: "Unable to change password"
        });
    }
};