import { useNavigate } from "react-router-dom";
import React from "react";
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

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1>
            Your Campus Journey,
            <span> Shared Together.</span>
          </h1>

          <p>
            Connect with fellow students and faculty.
            Share rides, split fuel costs and make
            every journey affordable.
          </p>

          <div className="hero-buttons">
            <button
              className="primary-btn"
              onClick={handleFindRide}
            >
              Find a Ride →
            </button>

            <button
              className="secondary-btn"
              onClick={handleOfferRide}
            >
              Offer a Ride
            </button>
          </div>

          <div className="hero-stats">
            <div>
              <h2>100+</h2>
              <p>Potential Users</p>
            </div>

            <div>
              <h2>Smart</h2>
              <p>Ride Matching</p>
            </div>

            <div>
              <h2>Easy</h2>
              <p>Cost Sharing</p>
            </div>
          </div>
        </div>

        <div className="hero-image">
          <div className="car-card">
            🚗
            <h3>Share Your Journey</h3>
            <p>Travel together, save together.</p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-section" id="how-it-works">
        <h2>How SAHA YATRA Works</h2>

        <p className="section-description">
          Three simple steps to make your campus travel easier.
        </p>

        <div className="steps">
          <div className="step-card">
            <h3>01. Create Account</h3>
            <p>
              Register using your college email
              and create your verified profile.
            </p>
          </div>

          <div className="step-card">
            <h3>02. Find or Offer Ride</h3>
            <p>
              Publish your journey or search
              for available rides.
            </p>
          </div>

          <div className="step-card">
            <h3>03. Travel Together</h3>
            <p>
              Connect with fellow students
              and share your travel expenses.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features-section" id="features">
        <h2>Why Choose SAHA YATRA?</h2>

        <div className="features">
          <div className="feature-card">
            <h3>Verified Community</h3>
            <p>College-based user verification.</p>
          </div>

          <div className="feature-card">
            <h3>Smart Matching</h3>
            <p>Find rides based on route and time.</p>
          </div>

          <div className="feature-card">
            <h3>Fair Cost Sharing</h3>
            <p>Calculate and share fuel expenses.</p>
          </div>

          <div className="feature-card">
            <h3>Live Updates</h3>
            <p>Receive real-time ride notifications.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;