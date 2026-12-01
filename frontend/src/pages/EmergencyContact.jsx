
import { useEffect, useState } from "react";
import API from "../services/api";
import "./EmergencyContact.css";

function EmergencyContact() {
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

        setFormData((previous) => ({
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
            <div className="emergency-contact-page">
                <p>Loading emergency contact...</p>
            </div>
        );
    }

    return (
        <div className="emergency-contact-page">

            <div className="emergency-contact-card">

                <div className="emergency-contact-heading">
                    <h1>🚨 Emergency Contact</h1>

                    <p>
                        Add someone we can help you contact during
                        an emergency.
                    </p>
                </div>

                {message && (
                    <div className="contact-success">
                        ✅ {message}
                    </div>
                )}

                {error && (
                    <div className="contact-error">
                        ❌ {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="contact-form-group">
                        <label>Contact Person Name</label>

                        <input
                            type="text"
                            name="emergencyContactName"
                            value={formData.emergencyContactName}
                            onChange={handleChange}
                            placeholder="Enter contact person's name"
                            maxLength={80}
                            required
                        />
                    </div>

                    <div className="contact-form-group">
                        <label>Phone Number</label>

                        <input
                            type="tel"
                            name="emergencyContactPhone"
                            value={formData.emergencyContactPhone}
                            onChange={handleChange}
                            placeholder="Enter phone number"
                            maxLength={20}
                            required
                        />
                    </div>

                    <div className="contact-form-group">
                        <label>Relationship</label>

                        <select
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
                        className="save-contact-btn"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : "Save Emergency Contact"}
                    </button>

                </form>

                {formData.emergencyContactPhone && (
                    <div className="saved-contact-preview">
                        <h3>Saved Contact</h3>

                        <p>
                            <strong>Name:</strong>{" "}
                            {formData.emergencyContactName}
                        </p>

                        <p>
                            <strong>Phone:</strong>{" "}
                            {formData.emergencyContactPhone}
                        </p>

                        <p>
                            <strong>Relationship:</strong>{" "}
                            {formData.emergencyContactRelation || "Not specified"}
                        </p>

                        <a
                            href={`tel:${formData.emergencyContactPhone}`}
                            className="call-contact-btn"
                        >
                            📞 Call Emergency Contact
                        </a>
                    </div>
                )}

            </div>

        </div>
    );
}

export default EmergencyContact;
