import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";

function Register() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        enrollmentNumber: "",
        phone: "",
        password: "",
        confirmPassword: "",
        role: "student"
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // OTP verification states
    const [showOtpForm, setShowOtpForm] = useState(false);
    const [otp, setOtp] = useState("");

    // Resend OTP states
    const [resending, setResending] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    // ==========================================
    // OTP RESEND COUNTDOWN
    // ==========================================

    useEffect(() => {

        if (resendCooldown <= 0) {
            return;
        }

        const timer = setInterval(() => {
            setResendCooldown((previous) =>
                Math.max(previous - 1, 0)
            );
        }, 1000);

        return () => clearInterval(timer);

    }, [resendCooldown]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // ==========================================
    // REGISTER USER
    // ==========================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setLoading(true);

        try {

            await API.post("/auth/register", formData);

            setShowOtpForm(true);
            setResendCooldown(60);

            alert(
                "Registration successful! A verification OTP has been sent to your college email."
            );

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Registration failed."
            );

        } finally {

            setLoading(false);

        }
    };

    // ==========================================
    // VERIFY COLLEGE EMAIL OTP
    // ==========================================

    const handleVerifyOtp = async (e) => {

        e.preventDefault();

        setError("");

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter a valid 6-digit OTP.");
            return;
        }

        setLoading(true);

        try {

            const response = await API.post(
                "/auth/verify-email",
                {
                    email: formData.email.trim().toLowerCase(),
                    otp
                }
            );

            alert(
                response.data.message ||
                "College email verified successfully!"
            );

            navigate("/login");

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "OTP verification failed."
            );

        } finally {

            setLoading(false);

        }
    };

    // ==========================================
    // RESEND COLLEGE EMAIL OTP
    // ==========================================

    const handleResendOtp = async () => {

        if (resendCooldown > 0 || resending) {
            return;
        }

        setError("");
        setResending(true);

        try {

            const response = await API.post(
                "/auth/resend-otp",
                {
                    email: formData.email.trim().toLowerCase()
                }
            );

            setResendCooldown(
                response.data.resendCooldownSeconds || 60
            );

            setOtp("");

            alert(
                response.data.message ||
                "A new verification OTP has been sent to your college email."
            );

        } catch (error) {

            const retryAfter =
                error.response?.data?.retryAfterSeconds;

            if (retryAfter) {
                setResendCooldown(retryAfter);
            }

            setError(
                error.response?.data?.message ||
                "Failed to resend OTP. Please try again."
            );

        } finally {

            setResending(false);

        }
    };

    // ==========================================
    // OTP VERIFICATION SCREEN
    // ==========================================

    if (showOtpForm) {

        return (

            <div className="auth-container">

                <div className="auth-card">

                    <h1>Verify College Email</h1>

                    <p>
                        We have sent a 6-digit verification OTP to:
                    </p>

                    <strong>{formData.email}</strong>

                    <form onSubmit={handleVerifyOtp}>

                        <label>Enter Verification OTP</label>

                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength="6"
                            placeholder="Enter 6-digit OTP"
                            value={otp}
                            onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, "");
                                setOtp(value);
                            }}
                            required
                        />

                        <p>
                            Your OTP is valid for 10 minutes.
                        </p>

                        {error && (
                            <p className="error">{error}</p>
                        )}

                        <button
                            type="submit"
                            disabled={loading || otp.length !== 6}
                        >
                            {loading
                                ? "Verifying..."
                                : "Verify Email"}
                        </button>

                    </form>

                    <div style={{ marginTop: "20px" }}>

                        <button
                            type="button"
                            onClick={handleResendOtp}
                            disabled={resending || resendCooldown > 0}
                        >
                            {resending
                                ? "Sending OTP..."
                                : resendCooldown > 0
                                    ? `Resend OTP in ${resendCooldown}s`
                                    : "Resend OTP"}
                        </button>

                    </div>

                </div>

            </div>

        );
    }

    // ==========================================
    // REGISTRATION SCREEN
    // ==========================================

    return (

        <div className="auth-container">

            <div className="auth-card">

                <h1>Create Account</h1>

                <p>Join the SAHA YATRA community</p>

                <form onSubmit={handleSubmit}>

                    <label>Full Name</label>

                    <input
                        name="fullName"
                        placeholder="Enter full name"
                        value={formData.fullName}
                        onChange={handleChange}
                        required
                    />

                    <label>College Email</label>

                    <input
                        type="email"
                        name="email"
                        placeholder="Enter college email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <label>Role</label>

                    <select
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                    >
                        <option value="student">Student</option>
                        <option value="faculty">Faculty</option>
                    </select>

                    {formData.role === "student" && (
                        <>
                            <label>Enrollment Number</label>

                            <input
                                name="enrollmentNumber"
                                placeholder="Enter enrollment number"
                                value={formData.enrollmentNumber}
                                onChange={handleChange}
                                required
                            />
                        </>
                    )}

                    <label>Phone Number</label>

                    <input
                        type="tel"
                        name="phone"
                        placeholder="Enter phone number"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        name="password"
                        placeholder="Create password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />

                    <label>Confirm Password</label>

                    <input
                        type="password"
                        name="confirmPassword"
                        placeholder="Confirm password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                    />

                    {error && (
                        <p className="error">{error}</p>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Register"}
                    </button>

                </form>

                <p className="auth-link">
                    Already have an account?
                    <Link to="/login"> Login</Link>
                </p>

            </div>

        </div>

    );

}

export default Register;