import React from "react";

function About() {
    return (
        <div className="about-page">
            <style>{`
                .about-page {
                    max-width: 1180px;
                    margin: 0 auto;
                    padding: 55px 24px 70px;
                    color: #f1f5f9;
                }

                .about-hero {
                    position: relative;
                    overflow: hidden;
                    padding: 85px 30px;
                    text-align: center;
                    background: linear-gradient(135deg, #172b3d, #102d30);
                    border: 1px solid #293f50;
                    border-radius: 20px;
                    margin-bottom: 65px;
                }

                .about-hero::before {
                    content: "";
                    position: absolute;
                    width: 280px;
                    height: 280px;
                    border-radius: 50%;
                    border: 1px solid rgba(24, 197, 143, 0.15);
                    top: -150px;
                    right: -70px;
                }

                .about-hero::after {
                    content: "";
                    position: absolute;
                    width: 220px;
                    height: 220px;
                    border-radius: 50%;
                    border: 1px solid rgba(24, 197, 143, 0.12);
                    bottom: -140px;
                    left: -60px;
                }

                .about-eyebrow {
                    color: #18c58f;
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 3px;
                    text-transform: uppercase;
                    margin-bottom: 20px;
                }

                .about-title {
                    font-size: clamp(34px, 5vw, 52px);
                    font-weight: 800;
                    line-height: 1.2;
                    margin: 0 0 20px;
                    color: #f1f5f9;
                }

                .about-highlight {
                    color: #18c58f;
                }

                .about-subtitle {
                    max-width: 650px;
                    margin: 0 auto;
                    color: #a7b3c5;
                    font-size: 17px;
                    line-height: 1.8;
                }

                .about-section {
                    margin-bottom: 65px;
                    text-align: center;
                }

                .about-section-label {
                    color: #18c58f;
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 2px;
                    text-transform: uppercase;
                    margin-bottom: 12px;
                }

                .about-heading {
                    color: #f1f5f9;
                    font-size: 30px;
                    font-weight: 750;
                    margin: 0 0 22px;
                }

                .about-description {
                    max-width: 850px;
                    margin: 0 auto;
                    color: #a7b3c5;
                    font-size: 16px;
                    line-height: 1.9;
                }

                .about-mission-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 24px;
                    margin-bottom: 70px;
                }

                .about-info-card {
                    background: #172238;
                    border: 1px solid #29374d;
                    border-radius: 16px;
                    padding: 35px;
                    text-align: left;
                    transition: border-color 0.25s, transform 0.25s;
                }

                .about-info-card:hover {
                    border-color: #18c58f;
                    transform: translateY(-4px);
                }

                .about-card-number {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 42px;
                    height: 42px;
                    border-radius: 12px;
                    background: rgba(24, 197, 143, 0.12);
                    color: #18c58f;
                    font-size: 14px;
                    font-weight: 800;
                    margin-bottom: 22px;
                }

                .about-card-title {
                    color: #f1f5f9;
                    font-size: 23px;
                    font-weight: 700;
                    margin: 0 0 14px;
                }

                .about-card-text {
                    color: #a7b3c5;
                    font-size: 15px;
                    line-height: 1.85;
                    margin: 0;
                }

                .about-features-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 18px;
                    margin-top: 35px;
                    text-align: left;
                }

                .about-feature-card {
                    padding: 27px 22px;
                    background: #172238;
                    border: 1px solid #29374d;
                    border-radius: 15px;
                    transition: border-color 0.25s, transform 0.25s;
                }

                .about-feature-card:hover {
                    border-color: #18c58f;
                    transform: translateY(-4px);
                }

                .about-feature-number {
                    color: #18c58f;
                    font-size: 13px;
                    font-weight: 800;
                    letter-spacing: 1px;
                    margin-bottom: 22px;
                }

                .about-feature-title {
                    color: #f1f5f9;
                    font-size: 17px;
                    font-weight: 700;
                    margin: 0 0 12px;
                }

                .about-feature-text {
                    color: #a7b3c5;
                    font-size: 14px;
                    line-height: 1.8;
                    margin: 0;
                }

                .about-footer {
                    position: relative;
                    overflow: hidden;
                    text-align: center;
                    padding: 55px 25px;
                    background: #172b35;
                    border: 1px solid #29434b;
                    border-radius: 18px;
                    margin-top: 65px;
                }

                .about-footer h2 {
                    color: #f1f5f9;
                    font-size: clamp(25px, 4vw, 34px);
                    font-weight: 800;
                    margin: 0 0 14px;
                }

                .about-footer p {
                    color: #a7b3c5;
                    font-size: 15px;
                    line-height: 1.7;
                    margin: 0;
                }

                .about-footer-line {
                    width: 55px;
                    height: 3px;
                    background: #18c58f;
                    border-radius: 5px;
                    margin: 0 auto 25px;
                }

                @media (max-width: 900px) {
                    .about-features-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 650px) {
                    .about-page {
                        padding: 30px 16px 45px;
                    }

                    .about-hero {
                        padding: 65px 20px;
                        margin-bottom: 45px;
                    }

                    .about-subtitle {
                        font-size: 15px;
                    }

                    .about-section {
                        margin-bottom: 45px;
                    }

                    .about-heading {
                        font-size: 25px;
                    }

                    .about-mission-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                        margin-bottom: 50px;
                    }

                    .about-info-card {
                        padding: 27px;
                    }

                    .about-features-grid {
                        grid-template-columns: 1fr;
                        gap: 14px;
                    }

                    .about-feature-card {
                        padding: 23px;
                    }

                    .about-footer {
                        padding: 42px 20px;
                        margin-top: 45px;
                    }
                }
            `}</style>

            {/* Hero Section */}
            <section className="about-hero">
                <div className="about-eyebrow">
                    Our Story
                </div>

                <h1 className="about-title">
                    About <span className="about-highlight">SAHA YATRA</span>
                </h1>

                <p className="about-subtitle">
                    Making campus travel easier, more affordable, and more
                    connected through shared journeys.
                </p>
            </section>

            {/* Who We Are */}
            <section className="about-section">
                <div className="about-section-label">
                    Get to Know Us
                </div>

                <h2 className="about-heading">
                    Who We Are
                </h2>

                <p className="about-description">
                    SAHA YATRA is a campus-focused ride-sharing platform
                    designed to connect students and faculty members who are
                    travelling in the same direction. It helps campus
                    members share rides, coordinate journeys, and make better
                    use of available vehicle seats.
                </p>
            </section>

            {/* Mission and Vision */}
            <section className="about-mission-grid">
                <div className="about-info-card">
                    <div className="about-card-number">01</div>

                    <h2 className="about-card-title">
                        Our Mission
                    </h2>

                    <p className="about-card-text">
                        To make everyday campus transportation more
                        affordable, convenient, and accessible through
                        ride-sharing.
                    </p>
                </div>

                <div className="about-info-card">
                    <div className="about-card-number">02</div>

                    <h2 className="about-card-title">
                        Our Vision
                    </h2>

                    <p className="about-card-text">
                        To build a connected campus community where people
                        can travel together, share expenses, and reduce
                        unnecessary individual journeys.
                    </p>
                </div>
            </section>

            {/* Why Saha Yatra */}
            <section className="about-section">
                <div className="about-section-label">
                    What Makes Us Different
                </div>

                <h2 className="about-heading">
                    Why SAHA YATRA?
                </h2>

                <p className="about-description">
                    More than just a way to find a ride, SAHA YATRA helps
                    campus members make their everyday journeys more
                    connected, convenient, and informed.
                </p>

                <div className="about-features-grid">
                    <div className="about-feature-card">
                        <div className="about-feature-number">01 / TRAVEL</div>

                        <h3 className="about-feature-title">
                            Shared Travel
                        </h3>

                        <p className="about-feature-text">
                            Connect with other campus members travelling
                            along similar routes.
                        </p>
                    </div>

                    <div className="about-feature-card">
                        <div className="about-feature-number">02 / SAVINGS</div>

                        <h3 className="about-feature-title">
                            Cost Sharing
                        </h3>

                        <p className="about-feature-text">
                            Share travel expenses and reduce individual
                            commuting costs.
                        </p>
                    </div>

                    <div className="about-feature-card">
                        <div className="about-feature-number">03 / LOCATION</div>

                        <h3 className="about-feature-title">
                            Live Tracking
                        </h3>

                        <p className="about-feature-text">
                            Use ride location features to stay informed
                            during a journey.
                        </p>
                    </div>

                    <div className="about-feature-card">
                        <div className="about-feature-number">04 / SAFETY</div>

                        <h3 className="about-feature-title">
                            Safety Features
                        </h3>

                        <p className="about-feature-text">
                            Access available safety tools, including
                            emergency alerts.
                        </p>
                    </div>
                </div>
            </section>

            {/* Footer Section */}
            <section className="about-footer">
                <div className="about-footer-line"></div>

                <h2>
                    Travel Together. Share Together.
                </h2>

                <p>
                    SAHA YATRA — A better way to travel together.
                </p>
            </section>
        </div>
    );
}

export default About;