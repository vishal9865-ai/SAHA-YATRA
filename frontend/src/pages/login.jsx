import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const response = await API.post(
                "/auth/login",
                formData
            );

            login(
                response.data.user,
                response.data.token
            );

            // Redirect to Home page after successful login
            navigate("/");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to login. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="login-page">

            <style>{`

                .login-page {
                    min-height: calc(100vh - 78px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 65px 20px;
                    background:
                        radial-gradient(
                            ellipse at 50% 0%,
                            rgba(24, 197, 143, 0.07),
                            transparent 55%
                        ),
                        #0b1120;
                    color: #f1f5f9;
                }

                .login-layout {
                    width: 100%;
                    max-width: 1000px;
                    display: grid;
                    grid-template-columns: 1fr 420px;
                    align-items: center;
                    gap: 85px;
                }

                .login-intro {
                    max-width: 450px;
                }

                .login-eyebrow {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 23px;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 2px;
                }

                .login-eyebrow::before {
                    content: "";
                    width: 25px;
                    height: 2px;
                    background: #18c58f;
                }

                .login-intro h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(38px, 4vw, 53px);
                    line-height: 1.13;
                    letter-spacing: -1.8px;
                    font-weight: 850;
                }

                .login-intro h1 span {
                    color: #18c58f;
                }

                .login-intro > p {
                    margin-top: 22px;
                    color: #9aa8bc;
                    font-size: 15px;
                    line-height: 1.9;
                }

                .login-benefits {
                    display: flex;
                    flex-direction: column;
                    gap: 17px;
                    margin-top: 35px;
                }

                .login-benefit {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    color: #c0cad8;
                    font-size: 13px;
                }

                .login-benefit-mark {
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

                /* FORM */

                .login-form-panel {
                    width: 100%;
                    padding: 37px;
                    background: #111a2d;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
                }

                .login-form-heading {
                    margin-bottom: 29px;
                }

                .login-form-heading h2 {
                    margin: 0 0 9px;
                    color: #f1f5f9;
                    font-size: 25px;
                    font-weight: 800;
                    letter-spacing: -0.5px;
                }

                .login-form-heading p {
                    margin: 0;
                    color: #8796ab;
                    font-size: 13px;
                    line-height: 1.6;
                }

                .login-form {
                    display: flex;
                    flex-direction: column;
                }

                .login-form label {
                    margin-bottom: 9px;
                    color: #dce5f1;
                    font-size: 12px;
                    font-weight: 700;
                }

                .login-input {
                    width: 100%;
                    height: 47px;
                    margin-bottom: 21px;
                    padding: 0 14px;
                    outline: none;
                    border: 1px solid #34445d;
                    border-radius: 7px;
                    background: #0e192b;
                    color: #f1f5f9;
                    font-size: 13px;
                    transition: border-color 0.2s ease;
                }

                .login-input::placeholder {
                    color: #718198;
                }

                .login-input:focus {
                    border-color: #18c58f;
                    box-shadow: 0 0 0 3px rgba(24, 197, 143, 0.08);
                }

                .login-password-wrapper {
                    position: relative;
                    width: 100%;
                }

                .login-password-wrapper .login-input {
                    padding-right: 70px;
                }

                .login-password-toggle {
                    position: absolute;
                    top: 0;
                    right: 12px;
                    height: 47px;
                    border: none;
                    background: transparent;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .login-error {
                    margin: 0 0 18px;
                    padding: 11px 13px;
                    border: 1px solid rgba(248, 113, 113, 0.3);
                    border-radius: 7px;
                    background: rgba(248, 113, 113, 0.08);
                    color: #fca5a5;
                    font-size: 12px;
                    line-height: 1.6;
                }

                .login-submit {
                    width: 100%;
                    height: 48px;
                    margin-top: 3px;
                    border: 1px solid #18c58f;
                    border-radius: 7px;
                    background: #18c58f;
                    color: #061710;
                    font-size: 14px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .login-submit:hover:not(:disabled) {
                    background: #12a979;
                    border-color: #12a979;
                    transform: translateY(-1px);
                }

                .login-submit:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }

                .login-register {
                    margin: 25px 0 0;
                    padding-top: 21px;
                    border-top: 1px solid #29374d;
                    text-align: center;
                    color: #8997aa;
                    font-size: 12px;
                }

                .login-register a {
                    margin-left: 4px;
                    color: #18c58f;
                    font-weight: 750;
                    text-decoration: none;
                }

                .login-register a:hover {
                    text-decoration: underline;
                }

                @media (max-width: 800px) {
                    .login-layout {
                        max-width: 470px;
                        grid-template-columns: 1fr;
                        gap: 35px;
                    }

                    .login-intro {
                        max-width: 100%;
                        text-align: center;
                    }

                    .login-eyebrow {
                        justify-content: center;
                    }

                    .login-intro h1 {
                        font-size: 39px;
                    }

                    .login-intro > p {
                        margin-top: 14px;
                    }

                    .login-benefits {
                        display: none;
                    }
                }

                @media (max-width: 480px) {
                    .login-page {
                        min-height: calc(100vh - 68px);
                        padding: 45px 17px;
                    }

                    .login-intro h1 {
                        font-size: 34px;
                    }

                    .login-intro > p {
                        font-size: 13px;
                    }

                    .login-form-panel {
                        padding: 26px 21px;
                    }

                    .login-form-heading h2 {
                        font-size: 23px;
                    }
                }

            `}</style>

            <div className="login-layout">

                {/* INTRODUCTION */}

                <section className="login-intro">

                    <div className="login-eyebrow">
                        YOUR CAMPUS. YOUR COMMUNITY.
                    </div>

                    <h1>
                        Welcome
                        <span> back.</span>
                    </h1>

                    <p>
                        Your next journey is just a few steps away.
                        Sign in to discover rides, connect with fellow
                        travellers and make your campus commute easier.
                    </p>

                    <div className="login-benefits">

                        <div className="login-benefit">
                            <span className="login-benefit-mark">✓</span>
                            College email verified community
                        </div>

                        <div className="login-benefit">
                            <span className="login-benefit-mark">✓</span>
                            Find and share available rides
                        </div>

                        <div className="login-benefit">
                            <span className="login-benefit-mark">✓</span>
                            Convenient and transparent cost sharing
                        </div>

                    </div>

                </section>

                {/* LOGIN FORM */}

                <section className="login-form-panel">

                    <div className="login-form-heading">
                        <h2>Sign in</h2>

                        <p>
                            Enter your account details to continue.
                        </p>
                    </div>

                    <form
                        className="login-form"
                        onSubmit={handleSubmit}
                    >

                        <label htmlFor="login-email">
                            College Email
                        </label>

                        <input
                            id="login-email"
                            className="login-input"
                            type="email"
                            name="email"
                            placeholder="name@college.edu"
                            value={formData.email}
                            onChange={handleChange}
                            autoComplete="email"
                            required
                        />

                        <label htmlFor="login-password">
                            Password
                        </label>

                        <div className="login-password-wrapper">

                            <input
                                id="login-password"
                                className="login-input"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Enter your password"
                                value={formData.password}
                                onChange={handleChange}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="login-password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>

                        </div>

                        {error && (
                            <div className="login-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Sign in →"}
                        </button>

                    </form>

                    <p className="login-register">
                        Don't have an account?
                        <Link to="/register">Create an account</Link>
                    </p>

                </section>

            </div>

        </main>
    );
}

export default Login;