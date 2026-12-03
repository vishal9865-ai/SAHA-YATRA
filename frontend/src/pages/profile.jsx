import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

function Profile() {
    const { logout } = useAuth();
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

    const handleChoosePicture = () => {
        fileInputRef.current?.click();
    };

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

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setError("New password and confirmation password do not match.");
            setSuccess("");
            return;
        }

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
            <div className="sy-profile-loading">
                <div className="sy-loading-spinner"></div>
                <p>Loading your profile...</p>

                <style>{`
                    .sy-profile-loading {
                        min-height: 75vh;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        align-items: center;
                        gap: 15px;
                        background: #0b1120;
                        color: #a7b3c5;
                        font-size: 13px;
                    }

                    .sy-loading-spinner {
                        width: 35px;
                        height: 35px;
                        border: 3px solid #29374d;
                        border-top-color: #18c58f;
                        border-radius: 50%;
                        animation: sySpin 0.8s linear infinite;
                    }

                    @keyframes sySpin {
                        to { transform: rotate(360deg); }
                    }
                `}</style>
            </div>
        );
    }

    return (
        <main className="sy-profile-page">

            <style>{`
                .sy-profile-page {
                    min-height: calc(100vh - 70px);
                    padding: 42px 5% 65px;
                    background: #0b1120;
                    color: #f1f5f9;
                    font-family: inherit;
                }

                .sy-profile-container {
                    max-width: 1150px;
                    margin: 0 auto;
                }

                .sy-profile-back {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 25px;
                    color: #8d9bb0;
                    font-size: 12px;
                    font-weight: 650;
                    text-decoration: none;
                    transition: color 0.2s ease;
                    background: transparent;
border: none;
padding: 0;
font-family: inherit;
cursor: pointer;
                }

                .sy-profile-back:hover {
                    color: #18c58f;
                }

                .sy-profile-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 20px;
                    margin-bottom: 30px;
                }

                .sy-profile-eyebrow {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    margin-bottom: 10px;
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.8px;
                }

                .sy-profile-eyebrow::before {
                    content: "";
                    width: 22px;
                    height: 2px;
                    background: #18c58f;
                }

                .sy-profile-header h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(28px, 4vw, 36px);
                    font-weight: 850;
                    letter-spacing: -1.2px;
                }

                .sy-profile-header p {
                    margin: 9px 0 0;
                    color: #8998ad;
                    font-size: 13px;
                    line-height: 1.7;
                }

                .sy-header-avatar {
                    width: 72px;
                    height: 72px;
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                    border: 2px solid rgba(24, 197, 143, 0.55);
                    border-radius: 50%;
                    background: #172238;
                    color: #18c58f;
                    font-size: 27px;
                    font-weight: 800;
                }

                .sy-header-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .sy-profile-layout {
                    display: grid;
                    grid-template-columns: 245px minmax(0, 1fr);
                    align-items: start;
                    gap: 22px;
                }

                .sy-profile-sidebar {
                    position: sticky;
                    top: 95px;
                    padding: 20px;
                    border: 1px solid #29374d;
                    border-radius: 10px;
                    background: #111a2d;
                }

                .sy-sidebar-label {
                    margin: 0 0 14px;
                    color: #718198;
                    font-size: 9px;
                    font-weight: 800;
                    letter-spacing: 1.4px;
                }

                .sy-sidebar-user {
                    display: flex;
                    align-items: center;
                    gap: 11px;
                    padding-bottom: 18px;
                    margin-bottom: 15px;
                    border-bottom: 1px solid #29374d;
                }

                .sy-sidebar-avatar {
                    width: 39px;
                    height: 39px;
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                    border-radius: 50%;
                    background: rgba(24, 197, 143, 0.12);
                    color: #18c58f;
                    font-weight: 800;
                }

                .sy-sidebar-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .sy-sidebar-user-info {
                    min-width: 0;
                }

                .sy-sidebar-user-info strong {
                    display: block;
                    overflow: hidden;
                    color: #e5edf7;
                    font-size: 11px;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .sy-sidebar-user-info span {
                    display: block;
                    margin-top: 4px;
                    color: #8190a5;
                    font-size: 9px;
                    text-transform: capitalize;
                }

                .sy-sidebar-nav {
                    display: flex;
                    flex-direction: column;
                    gap: 5px;
                }

                .sy-sidebar-nav button {
                    width: 100%;
                    min-height: 42px;
                    display: flex;
                    align-items: center;
                    gap: 11px;
                    padding: 0 12px;
                    border: 1px solid transparent;
                    border-radius: 6px;
                    background: transparent;
                    color: #9ba9bc;
                    font-family: inherit;
                    font-size: 11px;
                    font-weight: 650;
                    text-align: left;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .sy-sidebar-nav button:hover {
                    border-color: #29374d;
                    background: #172238;
                    color: #f1f5f9;
                }

                .sy-sidebar-nav button.active {
                    border-color: rgba(24, 197, 143, 0.2);
                    background: rgba(24, 197, 143, 0.09);
                    color: #18c58f;
                }

                .sy-nav-indicator {
                    width: 6px;
                    height: 6px;
                    flex-shrink: 0;
                    border-radius: 50%;
                    background: currentColor;
                }

                .sy-sidebar-divider {
                    height: 1px;
                    margin: 16px 0;
                    background: #29374d;
                }

                .sy-logout-button {
                    width: 100%;
                    min-height: 40px;
                    border: 1px solid rgba(248, 113, 113, 0.2);
                    border-radius: 6px;
                    background: rgba(248, 113, 113, 0.06);
                    color: #f87171;
                    font-family: inherit;
                    font-size: 11px;
                    font-weight: 750;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .sy-logout-button:hover {
                    border-color: #f87171;
                    background: rgba(248, 113, 113, 0.12);
                }

                .sy-profile-content {
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 18px;
                }

                .sy-profile-message {
                    padding: 13px 16px;
                    border-radius: 7px;
                    font-size: 11px;
                    line-height: 1.6;
                }

                .sy-profile-message.error {
                    border: 1px solid rgba(248, 113, 113, 0.3);
                    background: rgba(248, 113, 113, 0.08);
                    color: #fca5a5;
                }

                .sy-profile-message.success {
                    border: 1px solid rgba(24, 197, 143, 0.25);
                    background: rgba(24, 197, 143, 0.07);
                    color: #80d9bb;
                }

                .sy-profile-card {
                    padding: 23px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #111a2d;
                }

                .sy-card-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    margin-bottom: 19px;
                }

                .sy-card-heading h2 {
                    margin: 0;
                    color: #e9eff8;
                    font-size: 14px;
                    font-weight: 800;
                }

                .sy-card-caption {
                    color: #718198;
                    font-size: 9px;
                    font-weight: 700;
                    letter-spacing: 0.6px;
                }

                .sy-picture-content {
                    display: flex;
                    align-items: center;
                    gap: 23px;
                }

                .sy-picture-preview {
                    width: 104px;
                    height: 104px;
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                    border: 2px solid #34445d;
                    border-radius: 50%;
                    background: #0e192b;
                    color: #18c58f;
                    font-size: 38px;
                    font-weight: 800;
                }

                .sy-picture-preview img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .sy-picture-actions {
                    min-width: 0;
                }

                .sy-picture-actions p {
                    margin: 0 0 14px;
                    color: #9ba9bc;
                    font-size: 11px;
                    line-height: 1.7;
                }

                .sy-picture-buttons {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 9px;
                }

                .sy-primary-button,
                .sy-secondary-button,
                .sy-danger-button {
                    min-height: 39px;
                    padding: 0 16px;
                    border-radius: 5px;
                    font-family: inherit;
                    font-size: 10px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .sy-primary-button {
                    border: 1px solid #18c58f;
                    background: #18c58f;
                    color: #061710;
                }

                .sy-primary-button:hover:not(:disabled) {
                    border-color: #12a979;
                    background: #12a979;
                }

                .sy-secondary-button {
                    border: 1px solid #34445d;
                    background: transparent;
                    color: #b5c1d1;
                }

                .sy-secondary-button:hover:not(:disabled) {
                    border-color: #18c58f;
                    color: #18c58f;
                }

                .sy-danger-button {
                    border: 1px solid rgba(248, 113, 113, 0.3);
                    background: transparent;
                    color: #f87171;
                }

                .sy-danger-button:hover:not(:disabled) {
                    background: rgba(248, 113, 113, 0.09);
                }

                .sy-primary-button:disabled,
                .sy-secondary-button:disabled,
                .sy-danger-button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .sy-picture-hint {
                    display: block;
                    margin-top: 11px;
                    color: #718198;
                    font-size: 9px;
                }

                .sy-account-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 12px;
                }

                .sy-account-item {
                    min-width: 0;
                    padding: 14px;
                    border: 1px solid #29374d;
                    border-radius: 6px;
                    background: #0e192b;
                }

                .sy-account-item span {
                    display: block;
                    margin-bottom: 7px;
                    color: #718198;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.5px;
                    text-transform: uppercase;
                }

                .sy-account-item strong {
                    display: block;
                    overflow-wrap: anywhere;
                    color: #e1e9f4;
                    font-size: 11px;
                    font-weight: 750;
                }

                .sy-verified {
                    color: #18c58f !important;
                }

                .sy-unverified {
                    color: #fbbf24 !important;
                }

                .sy-profile-form-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 16px;
                }

                .sy-profile-form-group {
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                }

                .sy-profile-form-group label {
                    margin-bottom: 8px;
                    color: #b9c5d5;
                    font-size: 10px;
                    font-weight: 700;
                }

                .sy-profile-form-group input {
                    width: 100%;
                    height: 43px;
                    box-sizing: border-box;
                    padding: 0 12px;
                    outline: none;
                    border: 1px solid #34445d;
                    border-radius: 5px;
                    background: #0e192b;
                    color: #f1f5f9;
                    font-family: inherit;
                    font-size: 11px;
                    transition: border-color 0.2s ease;
                }

                .sy-profile-form-group input::placeholder {
                    color: #718198;
                }

                .sy-profile-form-group input:focus {
                    border-color: #18c58f;
                    box-shadow: 0 0 0 3px rgba(24, 197, 143, 0.07);
                }

                .sy-profile-subheading {
                    margin: 24px 0 15px;
                    padding-top: 19px;
                    border-top: 1px solid #29374d;
                    color: #e2eaf4;
                    font-size: 12px;
                    font-weight: 800;
                }

                .sy-form-submit {
                    margin-top: 20px;
                }

                .sy-password-note {
                    margin: -7px 0 18px;
                    color: #8190a5;
                    font-size: 10px;
                    line-height: 1.7;
                }

                @media (max-width: 900px) {
                    .sy-profile-layout {
                        grid-template-columns: 1fr;
                    }

                    .sy-profile-sidebar {
                        position: static;
                    }

                    .sy-sidebar-nav {
                        display: grid;
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }

                    .sy-sidebar-nav button {
                        justify-content: center;
                        padding: 0 7px;
                        font-size: 10px;
                    }
                }

                @media (max-width: 600px) {
                    .sy-profile-page {
                        padding: 28px 15px 45px;
                    }

                    .sy-profile-header {
                        align-items: flex-start;
                    }

                    .sy-profile-header h1 {
                        font-size: 27px;
                    }

                    .sy-header-avatar {
                        width: 55px;
                        height: 55px;
                        font-size: 21px;
                    }

                    .sy-profile-card {
                        padding: 18px 15px;
                    }

                    .sy-sidebar-nav {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .sy-account-grid,
                    .sy-profile-form-grid {
                        grid-template-columns: 1fr;
                    }

                    .sy-picture-content {
                        align-items: flex-start;
                        flex-direction: column;
                    }

                    .sy-picture-preview {
                        width: 90px;
                        height: 90px;
                    }

                    .sy-picture-buttons {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .sy-picture-buttons button {
                        width: 100%;
                    }
                }
            `}</style>

            <div className="sy-profile-container">

                <button
                    type="button"
                    className="sy-profile-back"
                    onClick={() => navigate("/dashboard")}
                >
                    ← Back to Dashboard
                </button>

                <header className="sy-profile-header">

                    <div>
                        <div className="sy-profile-eyebrow">
                            ACCOUNT SETTINGS
                        </div>

                        <h1>My Profile</h1>

                        <p>
                            Manage your personal information, security
                            and emergency contact details.
                        </p>
                    </div>

                    <div className="sy-header-avatar">
                        {profile.profilePicture ? (
                            <img
                                src={getProfilePictureUrl()}
                                alt="Profile"
                            />
                        ) : (
                            profile.fullName?.charAt(0).toUpperCase() || "U"
                        )}
                    </div>

                </header>

                <div className="sy-profile-layout">

                    <aside className="sy-profile-sidebar">

                        <p className="sy-sidebar-label">
                            ACCOUNT
                        </p>

                        <div className="sy-sidebar-user">

                            <div className="sy-sidebar-avatar">
                                {profile.profilePicture ? (
                                    <img
                                        src={getProfilePictureUrl()}
                                        alt="Profile"
                                    />
                                ) : (
                                    profile.fullName?.charAt(0).toUpperCase() || "U"
                                )}
                            </div>

                            <div className="sy-sidebar-user-info">
                                <strong>{profile.fullName}</strong>
                                <span>{profile.role || "User"} Account</span>
                            </div>

                        </div>

                        <nav className="sy-sidebar-nav">

                            <button
                                type="button"
                                onClick={() => navigate("/dashboard")}
                            >
                                <span className="sy-nav-indicator"></span>
                                Dashboard
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/find-ride")}
                            >
                                <span className="sy-nav-indicator"></span>
                                Find a Ride
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/offer-ride")}
                            >
                                <span className="sy-nav-indicator"></span>
                                Offer a Ride
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/my-rides")}
                            >
                                <span className="sy-nav-indicator"></span>
                                My Rides
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/my-bookings")}
                            >
                                <span className="sy-nav-indicator"></span>
                                My Bookings
                            </button>

                            <button
                                type="button"
                                className="active"
                                onClick={() => navigate("/profile")}
                            >
                                <span className="sy-nav-indicator"></span>
                                My Profile
                            </button>

                        </nav>

                        <div className="sy-sidebar-divider"></div>

                        <button
                            type="button"
                            className="sy-logout-button"
                            onClick={handleLogout}
                        >
                            Sign Out
                        </button>

                    </aside>

                    <div className="sy-profile-content">

                        {error && (
                            <div className="sy-profile-message error">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="sy-profile-message success">
                                {success}
                            </div>
                        )}

                        {/* PROFILE PICTURE */}

                        <section className="sy-profile-card">

                            <div className="sy-card-heading">
                                <h2>Profile Picture</h2>
                                <span className="sy-card-caption">
                                    PERSONALIZATION
                                </span>
                            </div>

                            <div className="sy-picture-content">

                                <div className="sy-picture-preview">

                                    {profile.profilePicture ? (
                                        <img
                                            src={getProfilePictureUrl()}
                                            alt="Your profile"
                                        />
                                    ) : (
                                        profile.fullName?.charAt(0).toUpperCase() || "U"
                                    )}

                                </div>

                                <div className="sy-picture-actions">

                                    <p>
                                        Upload a clear profile picture to
                                        personalize your SAHA YATRA account.
                                    </p>

                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePictureUpload}
                                        style={{ display: "none" }}
                                    />

                                    <div className="sy-picture-buttons">

                                        <button
                                            type="button"
                                            className="sy-primary-button"
                                            onClick={handleChoosePicture}
                                            disabled={
                                                uploadingPicture ||
                                                removingPicture
                                            }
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
                                                className="sy-danger-button"
                                                onClick={handleRemovePicture}
                                                disabled={
                                                    uploadingPicture ||
                                                    removingPicture
                                                }
                                            >
                                                {removingPicture
                                                    ? "Removing..."
                                                    : "Remove Picture"}
                                            </button>
                                        )}

                                    </div>

                                    <small className="sy-picture-hint">
                                        JPG, PNG or WEBP. Maximum size: 5 MB.
                                    </small>

                                </div>

                            </div>

                        </section>

                        {/* ACCOUNT INFORMATION */}

                        <section className="sy-profile-card">

                            <div className="sy-card-heading">
                                <h2>Account Information</h2>
                                <span className="sy-card-caption">
                                    ACCOUNT DETAILS
                                </span>
                            </div>

                            <div className="sy-account-grid">

                                <div className="sy-account-item">
                                    <span>Full Name</span>
                                    <strong>{profile.fullName || "Not available"}</strong>
                                </div>

                                <div className="sy-account-item">
                                    <span>Email Address</span>
                                    <strong>{profile.email || "Not available"}</strong>
                                </div>

                                <div className="sy-account-item">
                                    <span>Account Type</span>
                                    <strong>
                                        {profile.role?.toUpperCase() || "USER"}
                                    </strong>
                                </div>

                                <div className="sy-account-item">
                                    <span>College Email Verification</span>

                                    <strong
                                        className={
                                            profile.collegeEmailVerified
                                                ? "sy-verified"
                                                : "sy-unverified"
                                        }
                                    >
                                        {profile.collegeEmailVerified
                                            ? "Verified"
                                            : "Not Verified"}
                                    </strong>
                                </div>

                            </div>

                        </section>

                        {/* EDIT PROFILE */}

                        <section className="sy-profile-card">

                            <div className="sy-card-heading">
                                <h2>Edit Personal Details</h2>
                                <span className="sy-card-caption">
                                    PROFILE SETTINGS
                                </span>
                            </div>

                            <form onSubmit={handleProfileSubmit}>

                                <div className="sy-profile-form-grid">

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="profile-fullName">
                                            Full Name
                                        </label>

                                        <input
                                            id="profile-fullName"
                                            type="text"
                                            name="fullName"
                                            value={formData.fullName || ""}
                                            onChange={handleChange}
                                            placeholder="Enter your full name"
                                            required
                                        />
                                    </div>

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="profile-phone">
                                            Phone Number
                                        </label>

                                        <input
                                            id="profile-phone"
                                            type="tel"
                                            name="phone"
                                            value={formData.phone || ""}
                                            onChange={handleChange}
                                            placeholder="Enter your phone number"
                                            required
                                        />
                                    </div>

                                    {profile.role === "student" && (
                                        <div className="sy-profile-form-group">
                                            <label htmlFor="profile-enrollment">
                                                Enrollment Number
                                            </label>

                                            <input
                                                id="profile-enrollment"
                                                type="text"
                                                name="enrollmentNumber"
                                                value={
                                                    formData.enrollmentNumber || ""
                                                }
                                                onChange={handleChange}
                                                placeholder="Enter enrollment number"
                                                required
                                            />
                                        </div>
                                    )}

                                </div>

                                <h3 className="sy-profile-subheading">
                                    Emergency Contact
                                </h3>

                                <div className="sy-profile-form-grid">

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="emergency-name">
                                            Contact Name
                                        </label>

                                        <input
                                            id="emergency-name"
                                            type="text"
                                            name="emergencyContactName"
                                            value={
                                                formData.emergencyContactName || ""
                                            }
                                            onChange={handleChange}
                                            placeholder="Enter contact name"
                                        />
                                    </div>

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="emergency-phone">
                                            Contact Phone
                                        </label>

                                        <input
                                            id="emergency-phone"
                                            type="tel"
                                            name="emergencyContactPhone"
                                            value={
                                                formData.emergencyContactPhone || ""
                                            }
                                            onChange={handleChange}
                                            placeholder="Enter contact phone"
                                        />
                                    </div>

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="emergency-relation">
                                            Relationship
                                        </label>

                                        <input
                                            id="emergency-relation"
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

                                <div className="sy-form-submit">
                                    <button
                                        type="submit"
                                        className="sy-primary-button"
                                        disabled={saving}
                                    >
                                        {saving
                                            ? "Saving Changes..."
                                            : "Save Profile Changes"}
                                    </button>
                                </div>

                            </form>

                        </section>

                        {/* CHANGE PASSWORD */}

                        <section className="sy-profile-card">

                            <div className="sy-card-heading">
                                <h2>Change Password</h2>
                                <span className="sy-card-caption">
                                    ACCOUNT SECURITY
                                </span>
                            </div>

                            <p className="sy-password-note">
                                Update your account password regularly to
                                help keep your SAHA YATRA account secure.
                            </p>

                            <form onSubmit={handlePasswordSubmit}>

                                <div className="sy-profile-form-grid">

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="current-password">
                                            Current Password
                                        </label>

                                        <input
                                            id="current-password"
                                            type="password"
                                            name="currentPassword"
                                            value={passwordData.currentPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Enter current password"
                                            required
                                        />
                                    </div>

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="new-password">
                                            New Password
                                        </label>

                                        <input
                                            id="new-password"
                                            type="password"
                                            name="newPassword"
                                            value={passwordData.newPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Enter new password"
                                            minLength="8"
                                            required
                                        />
                                    </div>

                                    <div className="sy-profile-form-group">
                                        <label htmlFor="confirm-password">
                                            Confirm New Password
                                        </label>

                                        <input
                                            id="confirm-password"
                                            type="password"
                                            name="confirmPassword"
                                            value={passwordData.confirmPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Confirm new password"
                                            minLength="8"
                                            required
                                        />
                                    </div>

                                </div>

                                <div className="sy-form-submit">
                                    <button
                                        type="submit"
                                        className="sy-primary-button"
                                        disabled={changingPassword}
                                    >
                                        {changingPassword
                                            ? "Changing Password..."
                                            : "Update Password"}
                                    </button>
                                </div>

                            </form>

                        </section>

                    </div>

                </div>

            </div>

        </main>
    );
}

export default Profile;