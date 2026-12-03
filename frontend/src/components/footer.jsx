import React from "react";
import { Link } from "react-router-dom";

function Footer() {
    return (
        <footer className="site-footer">
            <style>{`
                .site-footer {
                    width: 100%;
                    background: #080e1a;
                    border-top: 1px solid #29374d;
                    color: #f1f5f9;
                }

                .footer-container {
                    width: min(100% - 64px, 1240px);
                    margin: 0 auto;
                    padding: 65px 0 35px;
                }

                .footer-main {
                    display: grid;
                    grid-template-columns: 1.7fr 1fr 1fr 1fr;
                    gap: 55px;
                    padding-bottom: 50px;
                }

                .footer-brand {
                    max-width: 330px;
                }

                .footer-logo {
                    display: inline-flex;
                    align-items: center;
                    gap: 11px;
                    margin-bottom: 20px;
                    color: #f1f5f9;
                    font-size: 20px;
                    font-weight: 850;
                    letter-spacing: 0.5px;
                    text-decoration: none;
                }

                .footer-logo-icon {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 36px;
                    height: 36px;
                    border-radius: 9px;
                    background: #18c58f;
                    color: #071b14;
                    font-size: 17px;
                    font-weight: 900;
                }

                .footer-logo span:last-child span {
                    color: #18c58f;
                }

                .footer-description {
                    margin: 0;
                    color: #91a0b5;
                    font-size: 13px;
                    line-height: 1.9;
                }

                .footer-heading {
                    margin: 5px 0 22px;
                    color: #f1f5f9;
                    font-size: 14px;
                    font-weight: 750;
                }

                .footer-links {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }

                .footer-links a {
                    width: fit-content;
                    color: #91a0b5;
                    font-size: 13px;
                    text-decoration: none;
                    transition: color 0.2s ease;
                }

                .footer-links a:hover {
                    color: #18c58f;
                }

                .footer-bottom {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    padding-top: 25px;
                    border-top: 1px solid #29374d;
                }

                .footer-copyright {
                    margin: 0;
                    color: #718096;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .footer-tagline {
                    color: #18c58f;
                    font-size: 12px;
                    font-weight: 650;
                }

                @media (max-width: 850px) {
                    .footer-main {
                        grid-template-columns: repeat(2, 1fr);
                        gap: 40px;
                    }

                    .footer-brand {
                        max-width: 100%;
                    }
                }

                @media (max-width: 550px) {
                    .footer-container {
                        width: calc(100% - 40px);
                        padding: 45px 0 25px;
                    }

                    .footer-main {
                        grid-template-columns: 1fr 1fr;
                        gap: 35px 20px;
                        padding-bottom: 35px;
                    }

                    .footer-brand {
                        grid-column: 1 / -1;
                    }

                    .footer-bottom {
                        align-items: flex-start;
                        flex-direction: column;
                        gap: 10px;
                    }
                }
            `}</style>

            <div className="footer-container">
                <div className="footer-main">

                    {/* BRAND */}
                    <div className="footer-brand">
                        <Link to="/" className="footer-logo">
                            <span className="footer-logo-icon">S</span>

                            <span>
                                SAHA<span>YATRA</span>
                            </span>
                        </Link>

                        <p className="footer-description">
                            Making campus journeys simpler, more affordable
                            and more connected. Find fellow travellers,
                            share rides and travel together with SAHA YATRA.
                        </p>
                    </div>

                    {/* QUICK LINKS */}
                    <div>
                        <h3 className="footer-heading">
                            Quick Links
                        </h3>

                        <div className="footer-links">
                            <Link to="/">Home</Link>
                            <Link to="/about">About Us</Link>
                            <Link to="/#features">Features</Link>
                            <Link to="/#how-it-works">How It Works</Link>
                        </div>
                    </div>

                    {/* RIDE LINKS */}
                    <div>
                        <h3 className="footer-heading">
                            Explore Rides
                        </h3>

                        <div className="footer-links">
                            <Link to="/find-ride">Find a Ride</Link>
                            <Link to="/offer-ride">Offer a Ride</Link>
                            <Link to="/login">My Dashboard</Link>
                            <Link to="/register">Join SAHA YATRA</Link>
                        </div>
                    </div>

                    {/* INFORMATION */}
                    <div>
                        <h3 className="footer-heading">
                            Information
                        </h3>

                        <div className="footer-links">
                            <Link to="/about">Our Mission</Link>
                            <Link to="/about">Our Vision</Link>
                            <Link to="/about">Why SAHA YATRA</Link>
                            <Link to="/emergency-contact">
                                Emergency Contact
                            </Link>
                        </div>
                    </div>

                </div>

                {/* BOTTOM BAR */}
                <div className="footer-bottom">
                    <p className="footer-copyright">
                        © {new Date().getFullYear()} SAHA YATRA.
                        All rights reserved.
                    </p>

                    <div className="footer-tagline">
                        Travel Together. Share Together.
                    </div>
                </div>
            </div>
        </footer>
    );
}

export default Footer;