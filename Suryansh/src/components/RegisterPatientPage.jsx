import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPatient } from "../services/patientService";
import { BLOOD_GROUPS } from "../utils/doctorPortalHelpers";

export default function RegisterPatientPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [createdPatient, setCreatedPatient] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setError("Patient name must be at least 2 characters.");
      return;
    }
    if (age && (Number(age) < 1 || Number(age) > 120)) {
      setError("Age must be between 1 and 120.");
      return;
    }
    if (cleanPhone && !/^\+?\d{10,15}$/.test(cleanPhone.replace(/[\s()-]/g, ""))) {
      setError("Enter a valid phone number with 10 to 15 digits.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const saved = await createPatient({
        name: cleanName,
        age: age ? Number(age) : null,
        phone: cleanPhone,
        bloodGroup,
      });
      setCreatedPatient(saved);
      setName("");
      setAge("");
      setPhone("");
    } catch (err) {
      setError(err?.message || "Could not register patient. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-container">
      <div style={{ marginBottom: 16 }}>
        <Link to="/doctor-portal/patients" style={{ color: "#0284c7", textDecoration: "none", fontWeight: 600 }}>
          ← Back to Patients Directory
        </Link>
      </div>

      <h2>Register New Patient</h2>
      <p className="subtitle">Add a new patient record to the MediSync hospital registry.</p>

      <div className="emg3-card" style={{ maxWidth: 560, margin: "0 auto" }}>
        <form className="emg3-form" onSubmit={handleSubmit}>
          <div className="emg3-field">
            <label htmlFor="reg-patient-name">Full Name</label>
            <input
              id="reg-patient-name"
              className="emg3-input"
              placeholder="e.g. Priya Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="emg3-field">
              <label htmlFor="reg-patient-age">Age</label>
              <input
                id="reg-patient-age"
                className="emg3-input"
                type="number"
                min="1"
                max="120"
                placeholder="32"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>

            <div className="emg3-field">
              <label htmlFor="reg-patient-blood">Blood Group</label>
              <select
                id="reg-patient-blood"
                className="emg3-select"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="emg3-field">
            <label htmlFor="reg-patient-phone">Phone Number</label>
            <input
              id="reg-patient-phone"
              className="emg3-input"
              type="tel"
              placeholder="+91 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          {error && <p className="appt-error" role="alert">{error}</p>}

          <button type="submit" className="emg3-btn" disabled={saving}>
            {saving ? "Registering..." : "Register Patient"}
          </button>
        </form>

        {createdPatient && (
          <div className="appt-success" role="status" style={{ marginTop: 16 }}>
            <p style={{ margin: "0 0 10px" }}>
              ✅ Registered <strong>{createdPatient.name}</strong> successfully!
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="hist-refresh-btn"
                onClick={() => navigate("/doctor-portal/patients")}
              >
                View All Patients
              </button>
              <button
                type="button"
                className="doc-queue-action-btn"
                onClick={() =>
                  navigate("/doctor-portal/appointments", {
                    state: { selectedPatient: createdPatient.name },
                  })
                }
              >
                Book Appointment for {createdPatient.name}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
