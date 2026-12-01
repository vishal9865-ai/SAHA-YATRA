const express = require("express");
const router = express.Router();

const {
    getMyProfile,
    updateMyProfile,
    changePassword,
    uploadProfilePicture,
    deleteProfilePicture
} = require("../controllers/profileController");

const authMiddleware = require("../middleware/authMiddleware");
const profileUpload = require("../middleware/profileUpload");

// Get logged-in user's profile
router.get("/", authMiddleware, getMyProfile);

// Update logged-in user's profile
router.put("/update", authMiddleware, updateMyProfile);

// Change logged-in user's password
router.put("/change-password", authMiddleware, changePassword);

// Upload or replace profile picture
router.post(
    "/upload-picture",
    authMiddleware,
    profileUpload.single("profilePicture"),
    uploadProfilePicture
);

// Remove profile picture
router.delete(
    "/picture",
    authMiddleware,
    deleteProfilePicture
);

module.exports = router;