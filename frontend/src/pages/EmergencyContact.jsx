import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

function EmergencyContact() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        emergencyContactName: "",
        emergencyContactPhone: "",
        emergencyContactRelation: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // Fetch saved emergency contact
    useEffect(() => {
        const fetchEmergencyContact = async () => {
            try {
                const response = await API.get("/auth/emergency-contact");

                const contact = response.data.emergencyContact;

                setFormData({
                    emergencyContactName: contact.name || "",
                    emergencyContactPhone: contact.phone || "",
                    emergencyContactRelation: contact.relation || ""
                });

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load emergency contact."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchEmergencyContact();
    }, []);

    // Handle input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    };

    // Save emergency contact
    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (
            !formData.emergencyContactName.trim() ||
            !formData.emergencyContactPhone.trim()
        ) {
            setError("Name and phone number are required.");
            return;
        }

        setSaving(true);

        try {
            const response = await API.put(
                "/auth/emergency-contact",
                formData
            );

            setMessage(
                response.data.message ||
                "Emergency contact saved successfully!"
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save emergency contact."
            );

        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="sy-emergency-loading">
                <div className="sy-emergency-spinner"></div>
                <p>Loading emergency contact...</p>

                <style>{`
                    .sy-emergency-loading {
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

                    .sy-emergency-spinner {
                        width: 35px;
                        height: 35px;
                        border: 3px solid #29374d;
                        border-top-color: #18c58f;
                        border-radius: 50%;
                        animation: emergencySpin 0.8s linear infinite;
                    }

                    @keyframes emergencySpin {
                        to {
                            transform: rotate(360deg);
                        }
                    }
                `}</style>
            </div>
        );
    }

    return (
        <main className="sy-emergency-page">

            <style>{`
                .sy-emergency-page {
                    min-height: calc(100vh - 70px);
                    padding: 45px 5% 70px;
                    background: #0b1120;
                    color: #f1f5f9;
                    font-family: inherit;
                }

                .sy-emergency-container {
                    max-width: 1050px;
                    margin: 0 auto;
                }

                .sy-emergency-back {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 27px;
                    padding: 0;
                    border: none;
                    background: transparent;
                    color: #8d9bb0;
                    font-family: inherit;
                    font-size: 12px;
                    font-weight: 650;
                    text-decoration: none;
                    cursor: pointer;
                    transition: color 0.2s ease;
                }

                .sy-emergency-back:hover {
                    color: #18c58f;
                }

                .sy-emergency-heading {
                    margin-bottom: 30px;
                }

                .sy-emergency-eyebrow {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 12px;
                    color: #18c58f;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.8px;
                }

                .sy-emergency-eyebrow::before {
                    content: "";
                    width: 23px;
                    height: 2px;
                    background: #18c58f;
                }

                .sy-emergency-heading h1 {
                    margin: 0;
                    color: #f1f5f9;
                    font-size: clamp(28px, 4vw, 38px);
                    font-weight: 850;
                    letter-spacing: -1.2px;
                }

                .sy-emergency-heading p {
                    max-width: 650px;
                    margin: 12px 0 0;
                    color: #8998ad;
                    font-size: 13px;
                    line-height: 1.8;
                }

                .sy-emergency-layout {
                    display: grid;
                    grid-template-columns: minmax(0, 1.35fr) minmax(260px, 0.85fr);
                    align-items: start;
                    gap: 22px;
                }

                .sy-emergency-card {
                    padding: 25px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #111a2d;
                }

                .sy-emergency-card-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    margin-bottom: 22px;
                }

                .sy-emergency-card-heading h2 {
                    margin: 0;
                    color: #e9eff8;
                    font-size: 15px;
                    font-weight: 800;
                }

                .sy-emergency-label {
                    color: #718198;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 1px;
                }

                .sy-emergency-form {
                    display: flex;
                    flex-direction: column;
                    gap: 19px;
                }

                .sy-emergency-form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .sy-emergency-form-group label {
                    color: #b9c5d5;
                    font-size: 10px;
                    font-weight: 750;
                }

                .sy-emergency-form-group input,
                .sy-emergency-form-group select {
                    width: 100%;
                    height: 45px;
                    box-sizing: border-box;
                    padding: 0 13px;
                    outline: none;
                    border: 1px solid #34445d;
                    border-radius: 5px;
                    background: #0e192b;
                    color: #f1f5f9;
                    font-family: inherit;
                    font-size: 11px;
                    transition: border-color 0.2s ease;
                }

                .sy-emergency-form-group input::placeholder {
                    color: #718198;
                }

                .sy-emergency-form-group select {
                    cursor: pointer;
                }

                .sy-emergency-form-group select option {
                    background: #111a2d;
                    color: #f1f5f9;
                }

                .sy-emergency-form-group input:focus,
                .sy-emergency-form-group select:focus {
                    border-color: #18c58f;
                    box-shadow: 0 0 0 3px rgba(24, 197, 143, 0.07);
                }

                .sy-emergency-save-button {
                    width: 100%;
                    min-height: 45px;
                    margin-top: 5px;
                    padding: 0 18px;
                    border: 1px solid #18c58f;
                    border-radius: 5px;
                    background: #18c58f;
                    color: #061710;
                    font-family: inherit;
                    font-size: 11px;
                    font-weight: 850;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .sy-emergency-save-button:hover:not(:disabled) {
                    border-color: #12a979;
                    background: #12a979;
                }

                .sy-emergency-save-button:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                .sy-emergency-message {
                    margin-bottom: 18px;
                    padding: 13px 15px;
                    border-radius: 6px;
                    font-size: 11px;
                    line-height: 1.6;
                }

                .sy-emergency-message.success {
                    border: 1px solid rgba(24, 197, 143, 0.25);
                    background: rgba(24, 197, 143, 0.07);
                    color: #80d9bb;
                }

                .sy-emergency-message.error {
                    border: 1px solid rgba(248, 113, 113, 0.3);
                    background: rgba(248, 113, 113, 0.08);
                    color: #fca5a5;
                }

                .sy-emergency-info {
                    padding: 22px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #111a2d;
                }

                .sy-emergency-info h3 {
                    margin: 0 0 12px;
                    color: #e9eff8;
                    font-size: 13px;
                    font-weight: 800;
                }

                .sy-emergency-info p {
                    margin: 0;
                    color: #8998ad;
                    font-size: 11px;
                    line-height: 1.8;
                }

                .sy-emergency-info-divider {
                    height: 1px;
                    margin: 20px 0;
                    background: #29374d;
                }

                .sy-saved-contact {
                    padding: 20px;
                    border: 1px solid #29374d;
                    border-radius: 9px;
                    background: #111a2d;
                }

                .sy-saved-contact-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    margin-bottom: 18px;
                }

                .sy-saved-contact-heading h2 {
                    margin: 0;
                    color: #e9eff8;
                    font-size: 13px;
                    font-weight: 800;
                }

                .sy-saved-contact-badge {
                    padding: 5px 8px;
                    border: 1px solid rgba(24, 197, 143, 0.2);
                    border-radius: 4px;
                    background: rgba(24, 197, 143, 0.08);
                    color: #18c58f;
                    font-size: 8px;
                    font-weight: 800;
                    letter-spacing: 0.5px;
                }

                .sy-saved-contact-details {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }

                .sy-saved-contact-row span {
                    display: block;
                    margin-bottom: 5px;
                    color: #718198;
                    font-size: 9px;
                    font-weight: 750;
                    letter-spacing: 0.5px;
                    text-transform: uppercase;
                }

                .sy-saved-contact-row strong {
                    display: block;
                    overflow-wrap: anywhere;
                    color: #e1e9f4;
                    font-size: 12px;
                    font-weight: 700;
                }

                .sy-emergency-call-button {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 100%;
                    min-height: 42px;
                    box-sizing: border-box;
                    margin-top: 20px;
                    padding: 0 14px;
                    border: 1px solid #34445d;
                    border-radius: 5px;
                    background: transparent;
                    color: #18c58f;
                    font-size: 11px;
                    font-weight: 800;
                    text-decoration: none;
                    transition: 0.2s ease;
                }

                .sy-emergency-call-button:hover {
                    border-color: #18c58f;
                    background: rgba(24, 197, 143, 0.08);
                }

                .sy-emergency-empty {
                    padding: 20px;
                    border: 1px dashed #34445d;
                    border-radius: 7px;
                    color: #8190a5;
                    font-size: 11px;
                    line-height: 1.8;
                    text-align: center;
                }

                @media (max-width: 800px) {
                    .sy-emergency-layout {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 600px) {
                    .sy-emergency-page {
                        padding: 28px 15px 45px;
                    }

                    .sy-emergency-card {
                        padding: 19px 15px;
                    }

                    .sy-emergency-info,
                    .sy-saved-contact {
                        padding: 18px 15px;
                    }

                    .sy-emergency-heading h1 {
                        font-size: 28px;
                    }
                }
            `}</style>

            <div className="sy-emergency-container">

                <button
                    type="button"
                    className="sy-emergency-back"
                    onClick={() => navigate("/dashboard")}
                >
                    ← Back to Dashboard
                </button>

                <header className="sy-emergency-heading">

                    <div className="sy-emergency-eyebrow">
                        TRAVEL SAFETY
                    </div>

                    <h1>Emergency Contact</h1>

                    <p>
                        Add someone you trust who can be contacted
                        if you need assistance during a journey.
                    </p>

                </header>

                <div className="sy-emergency-layout">

                    <section className="sy-emergency-card">

                        <div className="sy-emergency-card-heading">
                            <h2>Contact Details</h2>

                            <span className="sy-emergency-label">
                                SAFETY SETTINGS
                            </span>
                        </div>

                        {message && (
                            <div className="sy-emergency-message success">
                                {message}
                            </div>
                        )}

                        {error && (
                            <div className="sy-emergency-message error">
                                {error}
                            </div>
                        )}

                        <form
                            className="sy-emergency-form"
                            onSubmit={handleSubmit}
                        >

                            <div className="sy-emergency-form-group">

                                <label htmlFor="emergency-contact-name">
                                    Contact Person Name
                                </label>

                                <input
                                    id="emergency-contact-name"
                                    type="text"
                                    name="emergencyContactName"
                                    value={formData.emergencyContactName}
                                    onChange={handleChange}
                                    placeholder="Enter contact person's name"
                                    maxLength={80}
                                    required
                                />

                            </div>

                            <div className="sy-emergency-form-group">

                                <label htmlFor="emergency-contact-phone">
                                    Phone Number
                                </label>

                                <input
                                    id="emergency-contact-phone"
                                    type="tel"
                                    name="emergencyContactPhone"
                                    value={formData.emergencyContactPhone}
                                    onChange={handleChange}
                                    placeholder="Enter phone number"
                                    maxLength={20}
                                    required
                                />

                            </div>

                            <div className="sy-emergency-form-group">

                                <label htmlFor="emergency-contact-relation">
                                    Relationship
                                </label>

                                <select
                                    id="emergency-contact-relation"
                                    name="emergencyContactRelation"
                                    value={formData.emergencyContactRelation}
                                    onChange={handleChange}
                                >
                                    <option value="">
                                        Select relationship
                                    </option>

                                    <option value="Father">Father</option>
                                    <option value="Mother">Mother</option>
                                    <option value="Brother">Brother</option>
                                    <option value="Sister">Sister</option>
                                    <option value="Friend">Friend</option>
                                    <option value="Guardian">Guardian</option>
                                    <option value="Other">Other</option>
                                </select>

                            </div>

                            <button
                                type="submit"
                                className="sy-emergency-save-button"
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save Emergency Contact"}
                            </button>

                        </form>

                    </section>

                    <div className="sy-emergency-side">

                        <section className="sy-emergency-info">

                            <h3>Why add an emergency contact?</h3>

                            <p>
                                Having a trusted person's details saved
                                makes it easier to access their phone
                                number when you need it.
                            </p>

                            <div className="sy-emergency-info-divider"></div>

                            <p>
                                Keep the contact information accurate
                                and make sure the person knows they have
                                been added as your emergency contact.
                            </p>

                        </section>

                        <div style={{ height: "18px" }}></div>

                        <section className="sy-saved-contact">

                            <div className="sy-saved-contact-heading">
                                <h2>Saved Contact</h2>

                                {formData.emergencyContactPhone && (
                                    <span className="sy-saved-contact-badge">
                                        CONTACT ADDED
                                    </span>
                                )}
                            </div>

                            {formData.emergencyContactPhone ? (
                                <>
                                    <div className="sy-saved-contact-details">

                                        <div className="sy-saved-contact-row">
                                            <span>Contact Name</span>
                                            <strong>
                                                {formData.emergencyContactName}
                                            </strong>
                                        </div>

                                        <div className="sy-saved-contact-row">
                                            <span>Phone Number</span>
                                            <strong>
                                                {formData.emergencyContactPhone}
                                            </strong>
                                        </div>

                                        <div className="sy-saved-contact-row">
                                            <span>Relationship</span>
                                            <strong>
                                                {formData.emergencyContactRelation || "Not specified"}
                                            </strong>
                                        </div>

                                    </div>

                                    <a
                                        href={`tel:${formData.emergencyContactPhone}`}
                                        className="sy-emergency-call-button"
                                    >
                                        Call Emergency Contact
                                    </a>
                                </>
                            ) : (
                                <div className="sy-emergency-empty">
                                    No emergency contact has been saved yet.
                                    Add contact details using the form.
                                </div>
                            )}

                        </section>

                    </div>

                </div>

            </div>

        </main>
    );
}

export default EmergencyContact;