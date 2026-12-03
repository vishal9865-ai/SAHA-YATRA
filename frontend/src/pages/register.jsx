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

    const [showOtpForm, setShowOtpForm] = useState(false);
    const [otp, setOtp] = useState("");

    const [resending, setResending] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // OTP RESEND COUNTDOWN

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

    // REGISTER USER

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

    // VERIFY COLLEGE EMAIL OTP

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

    // RESEND OTP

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

    return (
        <main className="register-page">

            <style>{`

                .register-page {
                    min-height: calc(100vh - 78px);
                    padding: 65px 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background:
                        radial-gradient(
                            ellipse at 50% 0%,
                            rgba(24, 197, 143, 0.07),
                            transparent 55%
                        ),
                        #0b1120;
                    color: #f1f5f9;
                }

                .register-layout {
                    width: 100%;
                    max-width: 1100px;
                    display: grid;
                    grid-template-columns: 0.9fr 1.1fr;
                    align-items: center;
                    gap: 75px;
                }

                .register-intro {
                    max-width: 430px;
                }

                .register-eyebrow {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 23px;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 2px;
                }

                .register-eyebrow::before {
                    content: "";
                    width: 25px;
                    height: 2px;
                    background: #18c58f;
                }

                .register-intro h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(38px, 4vw, 52px);
                    line-height: 1.15;
                    letter-spacing: -1.8px;
                    font-weight: 850;
                }

                .register-intro h1 span {
                    color: #18c58f;
                }

                .register-intro > p {
                    margin-top: 22px;
                    color: #9aa8bc;
                    font-size: 14px;
                    line-height: 1.9;
                }

                .register-benefits {
                    display: flex;
                    flex-direction: column;
                    gap: 17px;
                    margin-top: 35px;
                }

                .register-benefit {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    color: #c0cad8;
                    font-size: 13px;
                }

                .register-benefit-mark {
                    width: 22px;
                    height: 22px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border: 1px solid rgba(24, 197, 143, 0.35);
                    border-radius: 50%;
                    color: #18c58f;
                    font-size: 12px;
                }

                /* REGISTRATION PANEL */

                .register-panel {
                    width: 100%;
                    padding: 35px;
                    background: #111a2d;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
                }

                .register-panel-heading {
                    margin-bottom: 26px;
                }

                .register-panel-heading h2 {
                    margin: 0 0 8px;
                    color: #f1f5f9;
                    font-size: 25px;
                    font-weight: 800;
                }

                .register-panel-heading p {
                    margin: 0;
                    color: #8796ab;
                    font-size: 13px;
                    line-height: 1.6;
                }

                .register-form {
                    display: flex;
                    flex-direction: column;
                }

                .register-form label {
                    margin-bottom: 8px;
                    color: #dce5f1;
                    font-size: 12px;
                    font-weight: 700;
                }

                .register-input,
                .register-select {
                    width: 100%;
                    height: 44px;
                    margin-bottom: 17px;
                    padding: 0 13px;
                    outline: none;
                    border: 1px solid #34445d;
                    border-radius: 7px;
                    background: #0e192b;
                    color: #f1f5f9;
                    font-size: 13px;
                    transition: border-color 0.2s ease;
                }

                .register-input::placeholder {
                    color: #718198;
                }

                .register-input:focus,
                .register-select:focus {
                    border-color: #18c58f;
                    box-shadow: 0 0 0 3px rgba(24, 197, 143, 0.08);
                }

                .register-select {
                    cursor: pointer;
                }

                .register-select option {
                    background: #111a2d;
                    color: #f1f5f9;
                }

                .register-password-wrapper {
                    position: relative;
                    width: 100%;
                }

                .register-password-wrapper .register-input {
                    padding-right: 65px;
                }

                .register-password-toggle {
                    position: absolute;
                    top: 0;
                    right: 12px;
                    height: 44px;
                    border: none;
                    background: transparent;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .register-error {
                    margin: 0 0 17px;
                    padding: 11px 13px;
                    border: 1px solid rgba(248, 113, 113, 0.3);
                    border-radius: 7px;
                    background: rgba(248, 113, 113, 0.08);
                    color: #fca5a5;
                    font-size: 12px;
                    line-height: 1.6;
                }

                .register-submit {
                    width: 100%;
                    height: 47px;
                    margin-top: 5px;
                    border: 1px solid #18c58f;
                    border-radius: 7px;
                    background: #18c58f;
                    color: #061710;
                    font-size: 14px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .register-submit:hover:not(:disabled) {
                    background: #12a979;
                    border-color: #12a979;
                    transform: translateY(-1px);
                }

                .register-submit:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .register-login-link {
                    margin: 23px 0 0;
                    padding-top: 19px;
                    border-top: 1px solid #29374d;
                    text-align: center;
                    color: #8997aa;
                    font-size: 12px;
                }

                .register-login-link a {
                    margin-left: 4px;
                    color: #18c58f;
                    font-weight: 750;
                    text-decoration: none;
                }

                .register-login-link a:hover {
                    text-decoration: underline;
                }

                /* OTP VERIFICATION */

                .otp-layout {
                    width: 100%;
                    max-width: 480px;
                }

                .otp-panel {
                    padding: 40px;
                    background: #111a2d;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
                }

                .otp-eyebrow {
                    margin-bottom: 20px;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 2px;
                }

                .otp-panel h2 {
                    margin: 0 0 12px;
                    color: #f1f5f9;
                    font-size: 27px;
                    font-weight: 800;
                }

                .otp-description {
                    margin: 0 0 12px;
                    color: #9aa8bc;
                    font-size: 13px;
                    line-height: 1.7;
                }

                .otp-email {
                    display: block;
                    margin-bottom: 27px;
                    color: #18c58f;
                    font-size: 14px;
                    overflow-wrap: anywhere;
                }

                .otp-form {
                    display: flex;
                    flex-direction: column;
                }

                .otp-form label {
                    margin-bottom: 10px;
                    color: #dce5f1;
                    font-size: 12px;
                    font-weight: 700;
                }

                .otp-input {
                    width: 100%;
                    height: 58px;
                    margin-bottom: 12px;
                    padding: 0 15px;
                    border: 1px solid #34445d;
                    border-radius: 8px;
                    outline: none;
                    background: #0e192b;
                    color: #18c58f;
                    text-align: center;
                    font-size: 25px;
                    font-weight: 800;
                    letter-spacing: 12px;
                }

                .otp-input:focus {
                    border-color: #18c58f;
                    box-shadow: 0 0 0 3px rgba(24, 197, 143, 0.08);
                }

                .otp-validity {
                    margin: 0 0 20px;
                    color: #7f8da3;
                    font-size: 11px;
                }

                .otp-submit {
                    width: 100%;
                    height: 48px;
                    border: 1px solid #18c58f;
                    border-radius: 7px;
                    background: #18c58f;
                    color: #061710;
                    font-size: 14px;
                    font-weight: 800;
                    cursor: pointer;
                }

                .otp-submit:hover:not(:disabled) {
                    background: #12a979;
                }

                .otp-submit:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                .otp-resend-area {
                    margin-top: 23px;
                    padding-top: 20px;
                    border-top: 1px solid #29374d;
                    text-align: center;
                }

                .otp-resend-area p {
                    margin: 0 0 12px;
                    color: #8997aa;
                    font-size: 12px;
                }

                .otp-resend-btn {
                    padding: 9px 15px;
                    border: 1px solid #34445d;
                    border-radius: 7px;
                    background: transparent;
                    color: #18c58f;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .otp-resend-btn:hover:not(:disabled) {
                    border-color: #18c58f;
                    background: rgba(24, 197, 143, 0.08);
                }

                .otp-resend-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                @media (max-width: 850px) {
                    .register-layout {
                        max-width: 520px;
                        grid-template-columns: 1fr;
                        gap: 35px;
                    }

                    .register-intro {
                        max-width: 100%;
                        text-align: center;
                    }

                    .register-eyebrow {
                        justify-content: center;
                    }

                    .register-intro h1 {
                        font-size: 39px;
                    }

                    .register-intro > p {
                        margin-top: 13px;
                    }

                    .register-benefits {
                        display: none;
                    }
                }

                @media (max-width: 520px) {
                    .register-page {
                        min-height: calc(100vh - 68px);
                        padding: 40px 15px;
                    }

                    .register-intro h1 {
                        font-size: 34px;
                    }

                    .register-intro > p {
                        font-size: 13px;
                    }

                    .register-panel {
                        padding: 25px 20px;
                    }

                    .otp-panel {
                        padding: 27px 21px;
                    }

                    .otp-panel h2 {
                        font-size: 24px;
                    }
                }

            `}</style>

            {/* OTP VERIFICATION SCREEN */}

            {showOtpForm ? (

                <div className="otp-layout">

                    <section className="otp-panel">

                        <div className="otp-eyebrow">
                            ACCOUNT VERIFICATION
                        </div>

                        <h2>Verify your email</h2>

                        <p className="otp-description">
                            We've sent a six-digit verification code
                            to your college email address.
                        </p>

                        <strong className="otp-email">
                            {formData.email}
                        </strong>

                        <form
                            className="otp-form"
                            onSubmit={handleVerifyOtp}
                        >

                            <label htmlFor="register-otp">
                                Verification code
                            </label>

                            <input
                                id="register-otp"
                                className="otp-input"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength="6"
                                placeholder="000000"
                                value={otp}
                                onChange={(e) => {
                                    const value =
                                        e.target.value.replace(/\D/g, "");

                                    setOtp(value);
                                }}
                                required
                            />

                            <p className="otp-validity">
                                Your OTP is valid for 10 minutes.
                            </p>

                            {error && (
                                <div className="register-error">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                className="otp-submit"
                                disabled={loading || otp.length !== 6}
                            >
                                {loading
                                    ? "Verifying..."
                                    : "Verify email →"}
                            </button>

                        </form>

                        <div className="otp-resend-area">

                            <p>
                                Didn't receive the verification code?
                            </p>

                            <button
                                type="button"
                                className="otp-resend-btn"
                                onClick={handleResendOtp}
                                disabled={resending || resendCooldown > 0}
                            >
                                {resending
                                    ? "Sending OTP..."
                                    : resendCooldown > 0
                                        ? `Resend OTP in ${resendCooldown}s`
                                        : "Resend verification code"}
                            </button>

                        </div>

                    </section>

                </div>

            ) : (

                /* REGISTRATION SCREEN */

                <div className="register-layout">

                    <section className="register-intro">

                        <div className="register-eyebrow">
                            JOIN THE COMMUNITY
                        </div>

                        <h1>
                            Your journey
                            <span> starts here.</span>
                        </h1>

                        <p>
                            Create your SAHA YATRA account and connect
                            with your college community. Discover rides,
                            share available seats and make everyday
                            travel more convenient.
                        </p>

                        <div className="register-benefits">

                            <div className="register-benefit">
                                <span className="register-benefit-mark">✓</span>
                                College email verification
                            </div>

                            <div className="register-benefit">
                                <span className="register-benefit-mark">✓</span>
                                Student and faculty accounts
                            </div>

                            <div className="register-benefit">
                                <span className="register-benefit-mark">✓</span>
                                Find and share campus rides
                            </div>

                        </div>

                    </section>

                    <section className="register-panel">

                        <div className="register-panel-heading">

                            <h2>Create account</h2>

                            <p>
                                Enter your details to get started.
                            </p>

                        </div>

                        <form
                            className="register-form"
                            onSubmit={handleSubmit}
                        >

                            <label htmlFor="register-full-name">
                                Full name
                            </label>

                            <input
                                id="register-full-name"
                                className="register-input"
                                name="fullName"
                                placeholder="Enter your full name"
                                value={formData.fullName}
                                onChange={handleChange}
                                autoComplete="name"
                                required
                            />

                            <label htmlFor="register-email">
                                College email
                            </label>

                            <input
                                id="register-email"
                                className="register-input"
                                type="email"
                                name="email"
                                placeholder="Enter your college email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />

                            <label htmlFor="register-role">
                                Account type
                            </label>

                            <select
                                id="register-role"
                                className="register-select"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                            >
                                <option value="student">Student</option>
                                <option value="faculty">Faculty</option>
                            </select>

                            {formData.role === "student" && (
                                <>
                                    <label htmlFor="register-enrollment">
                                        Enrollment number
                                    </label>

                                    <input
                                        id="register-enrollment"
                                        className="register-input"
                                        name="enrollmentNumber"
                                        placeholder="Enter enrollment number"
                                        value={formData.enrollmentNumber}
                                        onChange={handleChange}
                                        required
                                    />
                                </>
                            )}

                            <label htmlFor="register-phone">
                                Phone number
                            </label>

                            <input
                                id="register-phone"
                                className="register-input"
                                type="tel"
                                name="phone"
                                placeholder="Enter phone number"
                                value={formData.phone}
                                onChange={handleChange}
                                autoComplete="tel"
                                required
                            />

                            <label htmlFor="register-password">
                                Password
                            </label>

                            <div className="register-password-wrapper">

                                <input
                                    id="register-password"
                                    className="register-input"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Create a password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="register-password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>

                            </div>

                            <label htmlFor="register-confirm-password">
                                Confirm password
                            </label>

                            <div className="register-password-wrapper">

                                <input
                                    id="register-confirm-password"
                                    className="register-input"
                                    type={
                                        showConfirmPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="confirmPassword"
                                    placeholder="Confirm your password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="register-password-toggle"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                >
                                    {showConfirmPassword ? "Hide" : "Show"}
                                </button>

                            </div>

                            {error && (
                                <div className="register-error">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                className="register-submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Creating account..."
                                    : "Create account →"}
                            </button>

                        </form>

                        <p className="register-login-link">
                            Already have an account?
                            <Link to="/login">Sign in</Link>
                        </p>

                    </section>

                </div>

            )}

        </main>
    );
}

export default Register;