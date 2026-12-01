import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import "./profile.css";

function Profile() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [profile, setProfile] = useState({
        fullName: "",
        email: "",
        phone: "",
        enrollmentNumber: "",
        role: "",
        collegeEmailVerified: false,
        emergencyContactName: "",
        emergencyContactPhone: "",
        emergencyContactRelation: "",
        profilePicture: ""
    });

    const [formData, setFormData] = useState({});
    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const [uploadingPicture, setUploadingPicture] = useState(false);
    const [removingPicture, setRemovingPicture] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await API.get("/profile");

                const profileData =
                    response.data.user ||
                    response.data.profile ||
                    response.data;

                setProfile(profileData);

                setFormData({
                    fullName: profileData.fullName || "",
                    phone: profileData.phone || "",
                    enrollmentNumber: profileData.enrollmentNumber || "",
                    emergencyContactName:
                        profileData.emergencyContactName || "",
                    emergencyContactPhone:
                        profileData.emergencyContactPhone || "",
                    emergencyContactRelation:
                        profileData.emergencyContactRelation || ""
                });

            } catch (err) {
                console.error("Profile loading error:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load your profile."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const getProfilePictureUrl = () => {
        if (!profile.profilePicture) {
            return "";
        }

        if (profile.profilePicture.startsWith("http")) {
            return profile.profilePicture;
        }

        return `http://localhost:5000${profile.profilePicture}`;
    };

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;

        setPasswordData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Open device file picker
    const handleChoosePicture = () => {
        fileInputRef.current?.click();
    };

    // Upload or replace profile picture
    const handlePictureUpload = async (e) => {
        const file = e.target.files?.[0];

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Only JPG, PNG and WEBP images are allowed.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            e.target.value = "";
            return;
        }

        try {
            setUploadingPicture(true);
            setError("");
            setSuccess("");

            const imageData = new FormData();

            imageData.append("profilePicture", file);

            const response = await API.post(
                "/profile/upload-picture",
                imageData
            );

            const updatedProfile =
                response.data.user ||
                response.data.profile ||
                response.data;

            setProfile(prev => ({
                ...prev,
                ...updatedProfile
            }));

            setSuccess(
                response.data.message ||
                "Profile picture uploaded successfully!"
            );

        } catch (err) {
            console.error("Profile picture upload error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to upload profile picture."
            );

        } finally {
            setUploadingPicture(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    // Remove profile picture
    const handleRemovePicture = async () => {
        if (!profile.profilePicture) {
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to remove your profile picture?"
        );

        if (!confirmed) {
            return;
        }

        try {
            setRemovingPicture(true);
            setError("");
            setSuccess("");

            const response = await API.delete("/profile/picture");

            const updatedProfile =
                response.data.user ||
                response.data.profile ||
                response.data;

            setProfile(prev => ({
                ...prev,
                ...updatedProfile,
                profilePicture: updatedProfile.profilePicture || ""
            }));

            setSuccess(
                response.data.message ||
                "Profile picture removed successfully!"
            );

        } catch (err) {
            console.error("Profile picture removal error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to remove profile picture."
            );

        } finally {
            setRemovingPicture(false);
        }
    };

    const handleProfileSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await API.put(
                "/profile/update",
                formData
            );

            const updatedProfile =
                response.data.user ||
                response.data.profile ||
                response.data;

            setProfile(prev => ({
                ...prev,
                ...updatedProfile
            }));

            setSuccess(
                response.data.message ||
                "Profile updated successfully!"
            );

        } catch (err) {
            console.error("Profile update error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update your profile."
            );

        } finally {
            setSaving(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();

        try {
            setChangingPassword(true);
            setError("");
            setSuccess("");

            const response = await API.put(
                "/profile/change-password",
                passwordData
            );

            setPasswordData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

            setSuccess(
                response.data.message ||
                "Password changed successfully. Please log in again."
            );

        } catch (err) {
            console.error("Password change error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to change your password."
            );

        } finally {
            setChangingPassword(false);
        }
    };

    if (loading) {
        return (
            <div className="profile-loading">
                Loading your profile...
            </div>
        );
    }

    return (
        <div className="profile-container">

            <aside className="sidebar">

                <h2 className="dashboard-logo">
                    SAHA <span>YATRA</span>
                </h2>

                <div className="sidebar-menu">

                    <button onClick={() => navigate("/dashboard")}>
                        🏠 Dashboard
                    </button>

                    <button onClick={() => navigate("/find-ride")}>
                        🔍 Find a Ride
                    </button>

                    <button onClick={() => navigate("/offer-ride")}>
                        🚗 Offer a Ride
                    </button>

                    <button onClick={() => navigate("/my-rides")}>
                        🚘 My Rides
                    </button>

                    <button onClick={() => navigate("/my-bookings")}>
                        📋 My Bookings
                    </button>

                    <button
                        className="active"
                        onClick={() => navigate("/profile")}
                    >
                        👤 My Profile
                    </button>

                </div>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                >
                    🚪 Logout
                </button>

            </aside>

            <main className="profile-main">

                <div className="profile-header">

                    <div>
                        <h1>My Profile 👤</h1>

                        <p>
                            View and manage your SAHA YATRA account.
                        </p>
                    </div>

                    <div className="profile-avatar">
                        {profile.profilePicture ? (
                            <img
                                src={getProfilePictureUrl()}
                                alt="Profile"
                            />
                        ) : (
                            profile.fullName?.charAt(0).toUpperCase() || "U"
                        )}
                    </div>

                </div>

                {error && (
                    <div className="profile-message error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="profile-message success">
                        {success}
                    </div>
                )}

                {/* Profile Picture */}

                <section className="profile-card">

                    <h2>Profile Picture 📸</h2>

                    <div className="profile-picture-section">

                        <div className="profile-picture-preview">

                            {profile.profilePicture ? (
                                <img
                                    src={getProfilePictureUrl()}
                                    alt="Your profile"
                                />
                            ) : (
                                <div className="profile-picture-placeholder">
                                    {profile.fullName?.charAt(0).toUpperCase() || "U"}
                                </div>
                            )}

                        </div>

                        <div className="profile-picture-actions">

                            <p>
                                Upload a profile picture to personalize
                                your SAHA YATRA account.
                            </p>

                            <input
                                type="file"
                                ref={fileInputRef}
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handlePictureUpload}
                                style={{ display: "none" }}
                            />

                            <button
                                type="button"
                                className="profile-submit-button"
                                onClick={handleChoosePicture}
                                disabled={uploadingPicture || removingPicture}
                            >
                                {uploadingPicture
                                    ? "Uploading..."
                                    : profile.profilePicture
                                        ? "Replace Picture"
                                        : "Upload Picture"}
                            </button>

                            {profile.profilePicture && (
                                <button
                                    type="button"
                                    className="profile-remove-picture-button"
                                    onClick={handleRemovePicture}
                                    disabled={uploadingPicture || removingPicture}
                                >
                                    {removingPicture
                                        ? "Removing..."
                                        : "Remove Picture"}
                                </button>
                            )}

                            <small>
                                JPG, PNG or WEBP. Maximum size: 5 MB.
                            </small>

                        </div>

                    </div>

                </section>

                {/* Account Information */}

                <section className="profile-card">

                    <h2>Account Information</h2>

                    <div className="profile-account-info">

                        <div>
                            <span>Full Name</span>
                            <strong>{profile.fullName}</strong>
                        </div>

                        <div>
                            <span>Email Address</span>
                            <strong>{profile.email}</strong>
                        </div>

                        <div>
                            <span>Account Type</span>
                            <strong>
                                {profile.role?.toUpperCase()}
                            </strong>
                        </div>

                        <div>
                            <span>College Email Verification</span>
                            <strong>
                                {profile.collegeEmailVerified
                                    ? "Verified ✓"
                                    : "Not Verified"}
                            </strong>
                        </div>

                    </div>

                </section>

                {/* Edit Profile */}

                <section className="profile-card">

                    <h2>Edit Personal Details</h2>

                    <form onSubmit={handleProfileSubmit}>

                        <div className="profile-form-grid">

                            <div className="profile-form-group">
                                <label>Full Name</label>

                                <input
                                    type="text"
                                    name="fullName"
                                    value={formData.fullName || ""}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="profile-form-group">
                                <label>Phone Number</label>

                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone || ""}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            {profile.role === "student" && (
                                <div className="profile-form-group">
                                    <label>Enrollment Number</label>

                                    <input
                                        type="text"
                                        name="enrollmentNumber"
                                        value={
                                            formData.enrollmentNumber || ""
                                        }
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            )}

                        </div>

                        <h3 className="profile-subheading">
                            Emergency Contact
                        </h3>

                        <div className="profile-form-grid">

                            <div className="profile-form-group">
                                <label>Contact Name</label>

                                <input
                                    type="text"
                                    name="emergencyContactName"
                                    value={
                                        formData.emergencyContactName || ""
                                    }
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="profile-form-group">
                                <label>Contact Phone</label>

                                <input
                                    type="tel"
                                    name="emergencyContactPhone"
                                    value={
                                        formData.emergencyContactPhone || ""
                                    }
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="profile-form-group">
                                <label>Relationship</label>

                                <input
                                    type="text"
                                    name="emergencyContactRelation"
                                    value={
                                        formData.emergencyContactRelation || ""
                                    }
                                    onChange={handleChange}
                                    placeholder="e.g. Father, Mother, Friend"
                                />
                            </div>

                        </div>

                        <button
                            type="submit"
                            className="profile-submit-button"
                            disabled={saving}
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>

                    </form>

                </section>

                {/* Change Password */}

                <section className="profile-card">

                    <h2>Change Password 🔒</h2>

                    <form onSubmit={handlePasswordSubmit}>

                        <div className="profile-form-grid">

                            <div className="profile-form-group">
                                <label>Current Password</label>

                                <input
                                    type="password"
                                    name="currentPassword"
                                    value={passwordData.currentPassword}
                                    onChange={handlePasswordChange}
                                    required
                                />
                            </div>

                            <div className="profile-form-group">
                                <label>New Password</label>

                                <input
                                    type="password"
                                    name="newPassword"
                                    value={passwordData.newPassword}
                                    onChange={handlePasswordChange}
                                    minLength="8"
                                    required
                                />
                            </div>

                            <div className="profile-form-group">
                                <label>Confirm New Password</label>

                                <input
                                    type="password"
                                    name="confirmPassword"
                                    value={passwordData.confirmPassword}
                                    onChange={handlePasswordChange}
                                    minLength="8"
                                    required
                                />
                            </div>

                        </div>

                        <button
                            type="submit"
                            className="profile-submit-button"
                            disabled={changingPassword}
                        >
                            {changingPassword
                                ? "Changing Password..."
                                : "Change Password"}
                        </button>

                    </form>

                </section>

            </main>

        </div>
    );
}

export default Profile;