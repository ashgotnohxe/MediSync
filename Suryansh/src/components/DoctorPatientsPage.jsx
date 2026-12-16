import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useFetch } from "../hooks/useFetch";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

async function getPatients() {
  const response = await axiosClient.get("/patients");
  return response.data;
}

function PatientDialog({ mode, patient, onCancel, onSaved }) {
  const dialogRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isDeleting = mode === "delete";

  const titles = { add: "Add patient", edit: "Edit patient", delete: "Delete patient" };

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    let patientData;
    if (!isDeleting) {
      const form = new FormData(event.currentTarget);
      const name = form.get("name").trim();
      const phone = form.get("phone").trim();
      const age = form.get("age");

      if (!name) {
        setError("Enter the patient's name.");
        return;
      }
      if (phone && !/^\+?\d{10,15}$/.test(phone.replace(/[\s()-]/g, ""))) {
        setError("Enter a valid phone number with 10 to 15 digits.");
        return;
      }
      patientData = { name, phone, age: age ? Number(age) : null, bloodGroup: form.get("bloodGroup") };
    }

    setSaving(true);
    setError("");
    try {
      if (isDeleting) {
        await axiosClient.delete(`/patients/${patient.id}`);
        onSaved("Patient deleted.");
      } else if (mode === "edit") {
        await axiosClient.patch(`/patients/${patient.id}`, patientData);
        onSaved("Patient updated.");
      } else {
        await axiosClient.post("/patients", patientData);
        onSaved("Patient added.");
      }
    } catch (err) {
      setError(err.message || "Could not save the change. Please try again.");
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-box"
      style={{ width: "calc(100% - 2rem)" }}
      aria-labelledby="patient-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onCancel();
      }}
    >
      <h3 id="patient-dialog-title" className="modal-title">{titles[mode]}</h3>
      <form onSubmit={handleSubmit}>
        {isDeleting ? (
          <p>Delete <strong>{patient.name}</strong> from the patient registry?</p>
        ) : (
          <fieldset disabled={saving} style={{ border: 0, margin: 0, padding: 0 }}>
            <label className="auth-label" htmlFor="patient-name">Name</label>
            <input
              className="auth-input"
              id="patient-name"
              name="name"
              defaultValue={patient?.name}
              required
            />

            <label className="auth-label" htmlFor="patient-age">Age</label>
            <input
              className="auth-input"
              id="patient-age"
              name="age"
              type="number"
              min="1"
              max="120"
              defaultValue={patient?.age ?? ""}
            />

            <label className="auth-label" htmlFor="patient-phone">Phone</label>
            <input className="auth-input" id="patient-phone" name="phone" type="tel" defaultValue={patient?.phone} />

            <label className="auth-label" htmlFor="patient-blood-group">Blood group</label>
            <select
              className="auth-input"
              id="patient-blood-group"
              name="bloodGroup"
              defaultValue={patient?.bloodGroup || ""}
            >
              <option value="">Unknown</option>
              {BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
          </fieldset>
        )}

        {error && <p className="appt-error" role="alert">{error}</p>}
        <div className="emg3-controls">
          <button type="button" className="hist-refresh-btn" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className={isDeleting ? "emg3-btn emg3-btn-red" : "emg3-btn"} disabled={saving}>
            {saving ? "Saving..." : titles[mode]}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function PatientsPage() {
  const { data, loading, error, refetch } = useFetch(getPatients);
  const [searchTerm, setSearchTerm] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const patients = data || [];
  const term = searchTerm.trim().toLowerCase();
  const filteredPatients = patients.filter((patient) => {
    const nameMatches = (patient.name || "").toLowerCase().includes(term);
    const phoneMatches = String(patient.phone ?? "").includes(term);
    const groupMatches = !bloodGroup || patient.bloodGroup === bloodGroup;
    return (nameMatches || phoneMatches) && groupMatches;
  });

  filteredPatients.sort((first, second) => {
    if (sortBy === "age") {
      const firstAge = Number(first.age || Infinity);
      const secondAge = Number(second.age || Infinity);
      if (firstAge !== secondAge) return firstAge - secondAge;
    }
    return (first.name || "").localeCompare(second.name || "");
  });

  function openDialog(mode, patient) {
    setNotice("");
    setDialog({ mode, patient });
  }

  function handleSaved(message) {
    setDialog(null);
    setNotice(message);
    refetch();
  }

  return (
    <div className="page-container">
      <h2>Registered Patients</h2>

      {loading && <p role="status">Loading patients...</p>}
      {error && (
        <div className="empty-state">
          <p role="alert">Could not load patients. {error}</p>
          <button type="button" className="hist-refresh-btn" onClick={refetch}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="emg3-controls">
            <input
              className="emg3-input emg3-search"
              type="search"
              aria-label="Search by name or phone"
              placeholder="Search by name or phone..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <select
              className="emg3-select"
              aria-label="Filter by blood group"
              value={bloodGroup}
              onChange={(event) => setBloodGroup(event.target.value)}
            >
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
            <select
              className="emg3-select"
              aria-label="Sort patients"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="name">Name A–Z</option>
              <option value="age">Age (youngest first)</option>
            </select>
            <button type="button" className="emg3-btn" onClick={() => openDialog("add")}>Add patient</button>
          </div>

          {filteredPatients.length === 0 && (
            <div className="empty-state">
              <p>{patients.length ? "No patients match your filters." : "No patients registered yet."}</p>
            </div>
          )}

          <div className="card-list">
            {filteredPatients.map((patient) => (
              <div key={patient.id} className="card patient-card">
                <div className="card-header">
                  <h3>{patient.name}</h3>
                  <span className="badge sky-badge">{patient.bloodGroup || "N/A"}</span>
                </div>
                <div className="card-body">
                  <p><strong>Age:</strong> {patient.age || "Unknown"}</p>
                  <p><strong>Phone:</strong> {patient.phone || "No contact"}</p>
                </div>
                <div className="emg3-controls">
                  <button
                    type="button"
                    className="hist-refresh-btn"
                    onClick={() => openDialog("edit", patient)}
                    aria-label={`Edit ${patient.name}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="emg3-btn emg3-btn-red"
                    onClick={() => openDialog("delete", patient)}
                    aria-label={`Delete ${patient.name}`}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {dialog && (
        <PatientDialog {...dialog} onCancel={() => setDialog(null)} onSaved={handleSaved} />
      )}
      {notice && <div className="emg3-toast" role="status">{notice}</div>}
    </div>
  );
}

export default function DoctorPatientsPage() {
  if (localStorage.getItem("cb_role") !== "doctor") {
    return <Navigate to="/history" replace />;
  }
  return <PatientsPage />;
}
