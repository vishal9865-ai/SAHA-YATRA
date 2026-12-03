import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Home() {
    const navigate = useNavigate();
    const { user, token } = useAuth();

    const handleFindRide = () => {
        navigate(user && token ? "/find-ride" : "/login");
    };

    const handleOfferRide = () => {
        navigate(user && token ? "/offer-ride" : "/login");
    };

    const handleRegister = () => {
        navigate(user && token ? "/dashboard" : "/register");
    };

    return (
        <main className="home-page">
            <style>{`
                .home-page {
                    width: 100%;
                    min-height: 100vh;
                    background: #0b1120;
                    color: #f1f5f9;
                    overflow: hidden;
                }

                .home-page *,
                .home-page *::before,
                .home-page *::after {
                    box-sizing: border-box;
                }

                .home-container {
                    width: min(100% - 64px, 1240px);
                    margin: 0 auto;
                }

                /* HERO */

                .home-hero {
                    width: 100%;
                    position: relative;
                    padding: 100px 0;
                    background:
                        radial-gradient(
                            ellipse at 80% 45%,
                            rgba(24, 197, 143, 0.09),
                            transparent 40%
                        ),
                        #0b1120;
                    border-bottom: 1px solid #29374d;
                }

                .hero-layout {
                    display: grid;
                    grid-template-columns: 1.15fr 0.85fr;
                    align-items: center;
                    gap: 90px;
                }

                .hero-label {
                    display: flex;
                    align-items: center;
                    gap: 11px;
                    color: #18c58f;
                    font-size: 12px;
                    font-weight: 800;
                    letter-spacing: 2px;
                    margin-bottom: 25px;
                }

                .hero-label::before {
                    content: "";
                    width: 27px;
                    height: 2px;
                    background: #18c58f;
                }

                .hero-heading {
                    max-width: 700px;
                    margin: 0;
                    font-size: clamp(42px, 5.2vw, 68px);
                    line-height: 1.08;
                    font-weight: 850;
                    letter-spacing: -2.5px;
                    color: #f1f5f9;
                }

                .hero-heading span {
                    display: block;
                    color: #18c58f;
                }

                .hero-description {
                    max-width: 540px;
                    margin: 25px 0 32px;
                    color: #a7b3c5;
                    font-size: 16px;
                    line-height: 1.9;
                }

                .hero-actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 14px;
                }

                .home-primary-btn,
                .home-secondary-btn {
                    min-height: 48px;
                    padding: 13px 25px;
                    border-radius: 7px;
                    font-size: 14px;
                    font-weight: 750;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .home-primary-btn {
                    color: #061710;
                    background: #18c58f;
                    border: 1px solid #18c58f;
                }

                .home-primary-btn:hover {
                    background: #12a979;
                    border-color: #12a979;
                    transform: translateY(-2px);
                }

                .home-secondary-btn {
                    color: #e2e8f0;
                    background: transparent;
                    border: 1px solid #40506a;
                }

                .home-secondary-btn:hover {
                    color: #18c58f;
                    border-color: #18c58f;
                    background: rgba(24, 197, 143, 0.06);
                }

                .hero-trust {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 23px;
                    margin-top: 40px;
                    color: #8997aa;
                    font-size: 12px;
                }

                .hero-trust span {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .trust-dot {
                    width: 7px;
                    height: 7px;
                    flex-shrink: 0;
                    border-radius: 50%;
                    background: #18c58f;
                }

                /* ROUTE CARD */

                .route-visual {
                    width: 100%;
                    max-width: 440px;
                    margin-left: auto;
                    padding: 32px;
                    background: #111a2d;
                    border: 1px solid #29374d;
                    border-radius: 14px;
                    box-shadow: 0 20px 55px rgba(0, 0, 0, 0.18);
                }

                .route-topline {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                    padding-bottom: 22px;
                    border-bottom: 1px solid #29374d;
                }

                .route-caption {
                    color: #8492a7;
                    font-size: 11px;
                    font-weight: 750;
                    letter-spacing: 1.3px;
                    text-transform: uppercase;
                }

                .route-status {
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 750;
                }

                .route-status::before {
                    content: "";
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: #18c58f;
                }

                .route-path {
                    padding: 32px 0 25px;
                }

                .route-point {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                }

                .route-marker {
                    width: 13px;
                    height: 13px;
                    flex-shrink: 0;
                    border: 3px solid #18c58f;
                    border-radius: 50%;
                }

                .route-marker.destination {
                    border-radius: 3px;
                    border-color: #a7b3c5;
                }

                .route-point-label {
                    margin-bottom: 6px;
                    color: #7f8da3;
                    font-size: 11px;
                    letter-spacing: 1px;
                    text-transform: uppercase;
                }

                .route-point-name {
                    color: #f1f5f9;
                    font-size: 15px;
                    font-weight: 700;
                }

                .route-connector {
                    height: 55px;
                    margin-left: 5px;
                    border-left: 1px dashed #18c58f;
                    opacity: 0.65;
                }

                .route-bottom {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 15px;
                    padding-top: 20px;
                    border-top: 1px solid #29374d;
                }

                .route-info-label {
                    margin-bottom: 7px;
                    color: #7f8da3;
                    font-size: 11px;
                }

                .route-info-value {
                    color: #e2e8f0;
                    font-size: 14px;
                    font-weight: 700;
                }

                .route-accent {
                    color: #18c58f;
                }

                /* INTRO STRIP */

                .home-intro-strip {
                    width: 100%;
                    padding: 30px 0;
                    background: #111a2d;
                    border-bottom: 1px solid #29374d;
                }

                .intro-strip-inner {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 35px;
                }

                .intro-stat {
                    padding: 9px 22px;
                    border-left: 2px solid #18c58f;
                }

                .intro-stat h3 {
                    margin: 0 0 7px;
                    color: #f1f5f9;
                    font-size: 21px;
                    font-weight: 800;
                }

                .intro-stat p {
                    margin: 0;
                    color: #8997aa;
                    font-size: 13px;
                }

                /* COMMON SECTION */

                .home-section {
                    width: 100%;
                    padding: 95px 0;
                }

                .section-eyebrow {
                    margin-bottom: 13px;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 2px;
                    text-transform: uppercase;
                }

                .section-heading {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(29px, 3vw, 40px);
                    line-height: 1.25;
                    letter-spacing: -1px;
                }

                .section-description {
                    max-width: 620px;
                    margin: 16px 0 0;
                    color: #91a0b5;
                    font-size: 14px;
                    line-height: 1.9;
                }

                /* HOW IT WORKS */

                .how-section {
                    background: #0d1627;
                    border-bottom: 1px solid #29374d;
                }

                .steps-list {
                    display: grid;
                    grid-template-columns: repeat(5, minmax(0, 1fr));
                    gap: 24px;
                    margin-top: 55px;
                    padding: 28px 0;
                    border-top: 1px solid #29374d;
                    border-bottom: 1px solid #29374d;
                }

                .step-item {
                    min-width: 0;
                    padding: 5px 10px 10px 0;
                }

                .step-number {
                    margin-bottom: 25px;
                    color: #18c58f;
                    font-size: 12px;
                    font-weight: 800;
                    letter-spacing: 1px;
                }

                .step-item h3 {
                    margin: 0 0 12px;
                    color: #e8edf5;
                    font-size: 16px;
                    line-height: 1.5;
                }

                .step-item p {
                    margin: 0;
                    color: #8d9bb0;
                    font-size: 13px;
                    line-height: 1.85;
                }

                /* FEATURES */

                .features-section {
                    width: 100%;
                    background: #111a2d;
                    border-bottom: 1px solid #29374d;
                }

                .features-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 25px;
                    margin-top: 48px;
                }

                .feature-item {
                    min-width: 0;
                    padding: 24px 20px;
                    background: #172238;
                    border: 1px solid #29374d;
                    border-radius: 12px;
                    transition: border-color 0.2s, transform 0.2s;
                }

                .feature-item:hover {
                    border-color: #18c58f;
                    transform: translateY(-4px);
                }

                .feature-index {
                    margin-bottom: 23px;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 1px;
                }

                .feature-item h3 {
                    margin: 0 0 12px;
                    color: #e8edf5;
                    font-size: 16px;
                    line-height: 1.5;
                }

                .feature-item p {
                    margin: 0;
                    color: #91a0b5;
                    font-size: 13px;
                    line-height: 1.85;
                }

                /* CTA */

                .home-cta-section {
                    width: 100%;
                    padding: 80px 0;
                    background: #0b1120;
                }

                .home-cta {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 35px;
                    padding: 42px;
                    background: #132b2b;
                    border: 1px solid rgba(24, 197, 143, 0.25);
                    border-radius: 13px;
                }

                .home-cta h2 {
                    margin: 0 0 12px;
                    color: #f1f5f9;
                    font-size: clamp(22px, 3vw, 29px);
                    line-height: 1.35;
                }

                .home-cta p {
                    max-width: 590px;
                    margin: 0;
                    color: #a7b3c5;
                    font-size: 13px;
                    line-height: 1.8;
                }

                .home-cta .home-primary-btn {
                    flex-shrink: 0;
                }

                /* TABLET */

                @media (max-width: 1000px) {
                    .hero-layout {
                        gap: 45px;
                    }

                    .hero-heading {
                        font-size: 49px;
                    }

                    .steps-list {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                        row-gap: 35px;
                    }

                    .features-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                /* MOBILE */

                @media (max-width: 700px) {
                    .home-container {
                        width: calc(100% - 40px);
                    }

                    .home-hero {
                        padding: 70px 0;
                    }

                    .hero-layout {
                        grid-template-columns: 1fr;
                        gap: 45px;
                    }

                    .hero-heading {
                        font-size: clamp(38px, 9vw, 48px);
                        letter-spacing: -1.5px;
                    }

                    .hero-description {
                        font-size: 14px;
                    }

                    .hero-trust {
                        gap: 15px;
                        margin-top: 30px;
                    }

                    .route-visual {
                        max-width: 100%;
                        margin: 0;
                        padding: 25px;
                    }

                    .intro-strip-inner {
                        grid-template-columns: 1fr;
                        gap: 20px;
                    }

                    .home-section {
                        padding: 70px 0;
                    }

                    .steps-list {
                        grid-template-columns: 1fr;
                        gap: 0;
                        padding: 10px 0;
                        border-bottom: none;
                    }

                    .step-item {
                        padding: 25px 0;
                        border-bottom: 1px solid #29374d;
                    }

                    .step-number {
                        margin-bottom: 12px;
                    }

                    .features-grid {
                        grid-template-columns: 1fr;
                        gap: 15px;
                    }

                    .feature-item {
                        padding: 24px;
                    }

                    .home-cta-section {
                        padding: 55px 0;
                    }

                    .home-cta {
                        align-items: flex-start;
                        flex-direction: column;
                        padding: 30px 24px;
                    }
                }

                @media (max-width: 400px) {
                    .home-container {
                        width: calc(100% - 32px);
                    }

                    .hero-heading {
                        font-size: 36px;
                    }

                    .hero-actions {
                        flex-direction: column;
                    }

                    .hero-actions button {
                        width: 100%;
                    }

                    .route-visual {
                        padding: 20px;
                    }

                    .route-point-name {
                        font-size: 14px;
                    }

                    .route-bottom {
                        gap: 10px;
                    }

                    .route-info-value {
                        font-size: 12px;
                    }
                }
            `}</style>

            {/* HERO */}

            <section className="home-hero">
                <div className="home-container hero-layout">
                    <div>
                        <div className="hero-label">
                            CAMPUS MOBILITY, REIMAGINED
                        </div>

                        <h1 className="hero-heading">
                            Better journeys.
                            <span>Shared together.</span>
                        </h1>

                        <p className="hero-description">
                            Make your everyday campus commute simpler.
                            Find fellow travellers, share available seats
                            and split travel expenses through one connected
                            ride-sharing platform.
                        </p>

                        <div className="hero-actions">
                            <button
                                className="home-primary-btn"
                                onClick={handleFindRide}
                            >
                                Find a ride →
                            </button>

                            <button
                                className="home-secondary-btn"
                                onClick={handleOfferRide}
                            >
                                Offer a ride
                            </button>
                        </div>

                        <div className="hero-trust">
                            <span>
                                <i className="trust-dot"></i>
                                College community
                            </span>

                            <span>
                                <i className="trust-dot"></i>
                                Shared travel costs
                            </span>

                            <span>
                                <i className="trust-dot"></i>
                                Connected journeys
                            </span>
                        </div>
                    </div>

                    <div className="route-visual">
                        <div className="route-topline">
                            <span className="route-caption">
                                A shared journey
                            </span>

                            <span className="route-status">
                                SAHA YATRA
                            </span>
                        </div>

                        <div className="route-path">
                            <div className="route-point">
                                <div className="route-marker"></div>

                                <div>
                                    <div className="route-point-label">
                                        Starting point
                                    </div>

                                    <div className="route-point-name">
                                        Your pickup location
                                    </div>
                                </div>
                            </div>

                            <div className="route-connector"></div>

                            <div className="route-point">
                                <div className="route-marker destination"></div>

                                <div>
                                    <div className="route-point-label">
                                        Destination
                                    </div>

                                    <div className="route-point-name">
                                        Your campus
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="route-bottom">
                            <div>
                                <div className="route-info-label">
                                    Travel together
                                </div>

                                <div className="route-info-value">
                                    <span className="route-accent">
                                        More
                                    </span>{" "}
                                    connected
                                </div>
                            </div>

                            <div>
                                <div className="route-info-label">
                                    Share expenses
                                </div>

                                <div className="route-info-value">
                                    <span className="route-accent">
                                        Less
                                    </span>{" "}
                                    individual cost
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* INTRO STRIP */}

            <section className="home-intro-strip">
                <div className="home-container intro-strip-inner">
                    <div className="intro-stat">
                        <h3>Verified</h3>
                        <p>A college-focused community</p>
                    </div>

                    <div className="intro-stat">
                        <h3>Convenient</h3>
                        <p>Find and offer rides in one place</p>
                    </div>

                    <div className="intro-stat">
                        <h3>Affordable</h3>
                        <p>Share travel expenses fairly</p>
                    </div>
                </div>
            </section>

            {/* HOW IT WORKS */}

            <section
                className="home-section how-section"
                id="how-it-works"
            >
                <div className="home-container">
                    <div className="section-eyebrow">
                        THE PROCESS
                    </div>

                    <h2 className="section-heading">
                        How SAHA YATRA works
                    </h2>

                    <p className="section-description">
                        From finding a travel partner to reaching your
                        destination, everything you need for a shared
                        journey is in one place.
                    </p>

                    <div className="steps-list">
                        <div className="step-item">
                            <div className="step-number">
                                01 / ACCOUNT
                            </div>

                            <h3>Create your account</h3>

                            <p>
                                Register with your details and verify your
                                college email to join the community.
                            </p>
                        </div>

                        <div className="step-item">
                            <div className="step-number">
                                02 / DISCOVER
                            </div>

                            <h3>Find a ride</h3>

                            <p>
                                Search available rides using your pickup
                                location, destination and travel date.
                            </p>
                        </div>

                        <div className="step-item">
                            <div className="step-number">
                                03 / PUBLISH
                            </div>

                            <h3>Offer a ride</h3>

                            <p>
                                Publish your journey and make your
                                available seats accessible to others.
                            </p>
                        </div>

                        <div className="step-item">
                            <div className="step-number">
                                04 / BOOK
                            </div>

                            <h3>Book your seat</h3>

                            <p>
                                Select your seats, confirm your booking
                                and complete the payment process.
                            </p>
                        </div>

                        <div className="step-item">
                            <div className="step-number">
                                05 / TRAVEL
                            </div>

                            <h3>Travel together</h3>

                            <p>
                                Coordinate with fellow travellers using
                                ride chat, live tracking and safety features.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* FEATURES */}

            <section
                className="features-section"
                id="features"
            >
                <div className="home-container home-section">
                    <div className="section-eyebrow">
                        BUILT FOR YOUR JOURNEY
                    </div>

                    <h2 className="section-heading">
                        Everything you need to travel smarter.
                    </h2>

                    <p className="section-description">
                        Practical tools that make shared campus travel
                        more organised, convenient and connected.
                    </p>

                    <div className="features-grid">
                        <div className="feature-item">
                            <div className="feature-index">01</div>

                            <h3>Verified community</h3>

                            <p>
                                College email verification helps create
                                a trusted campus-based user community.
                            </p>
                        </div>

                        <div className="feature-item">
                            <div className="feature-index">02</div>

                            <h3>Ride discovery</h3>

                            <p>
                                Find available journeys based on pickup,
                                destination and departure date.
                            </p>
                        </div>

                        <div className="feature-item">
                            <div className="feature-index">03</div>

                            <h3>Transparent cost sharing</h3>

                            <p>
                                View calculated travel costs and share
                                expenses with fellow passengers.
                            </p>
                        </div>

                        <div className="feature-item">
                            <div className="feature-index">04</div>

                            <h3>Connected travel</h3>

                            <p>
                                Use notifications, ride chat, live
                                tracking and available safety features.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CALL TO ACTION */}

            <section className="home-cta-section">
                <div className="home-container">
                    <div className="home-cta">
                        <div>
                            <div className="section-eyebrow">
                                YOUR NEXT JOURNEY STARTS HERE
                            </div>

                            <h2>
                                Make your commute a shared experience.
                            </h2>

                            <p>
                                Join SAHA YATRA and connect with your
                                campus community. Find a seat or offer
                                one on your next journey.
                            </p>
                        </div>

                        <button
                            className="home-primary-btn"
                            onClick={handleRegister}
                        >
                            Get started →
                        </button>
                    </div>
                </div>
            </section>
        </main>
    );
}

export default Home;