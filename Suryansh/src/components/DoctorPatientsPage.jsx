import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import { AuthContext } from "../context/AuthContext";
import {
  getPatients,
  createPatient,
  updatePatient,
  deletePatient,
} from "../services/patientService";
import { getAppointments, deleteAppointment } from "../services/appointmentService";
import { getHistory, createHistory, deleteHistory } from "../services/historyService";
import { getOrders } from "../services/medicineService";
import { getEmergencies } from "../services/hospitalService";
import { BLOOD_GROUPS, readStoredUserRole } from "../utils/doctorPortalHelpers";

const PATIENTS_PAGE_SIZE = 6;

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
      patientData = {
        name,
        phone,
        age: age ? Number(age) : null,
        bloodGroup: form.get("bloodGroup"),
      };
    }

    setSaving(true);
    setError("");
    try {
      if (isDeleting) {
        await deletePatient(patient.id);
        onSaved("Patient deleted.");
      } else if (mode === "edit") {
        await updatePatient(patient.id, patientData);
        onSaved("Patient updated.");
      } else {
        await createPatient(patientData);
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
            <input
              className="auth-input"
              id="patient-phone"
              name="phone"
              type="tel"
              defaultValue={patient?.phone}
            />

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

function PatientRecordsModal({ patient, onClose, onBookAppointment }) {
  const [activeTab, setActiveTab] = useState("appointments");
  const [doctorName, setDoctorName] = useState("Dr. Ananya Rao");
  const [medicine, setMedicine] = useState("");
  const [notes, setNotes] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [actionError, setActionError] = useState("");

  const { data, loading, error, refetch } = useFetch(async () => {
    const [appts, history, orders, emergencies] = await Promise.all([
      getAppointments({ patient: patient.name }),
      getHistory(patient.name),
      getOrders({ username: patient.name }),
      getEmergencies({ username: patient.name }).catch(() => []),
    ]);
    return {
      appts: appts || [],
      history: history || [],
      orders: orders || [],
      emergencies: emergencies || [],
    };
  }, [patient.name]);

  const appts = data?.appts || [];
  const history = data?.history || [];
  const orders = data?.orders || [];
  const emergencies = data?.emergencies || [];

  async function handleAddNote(event) {
    event.preventDefault();
    if (!medicine.trim() || savingNote) return;
    setSavingNote(true);
    setActionError("");

    try {
      await createHistory({
        username: patient.name,
        type: "consult",
        date: new Date().toLocaleDateString(),
        doctor: doctorName.trim() || "Dr. Staff",
        duration: "10:00",
        medicine: medicine.trim(),
        medicineDescription: notes.trim() || "Prescribed during patient review.",
        medicineOrdered: false,
        time: Date.now(),
      });
      setMedicine("");
      setNotes("");
      setActiveTab("history");
      refetch();
    } catch (err) {
      setActionError(err?.message || "Could not save consultation note.");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleCancelAppt(id) {
    setActionError("");
    try {
      await deleteAppointment(id);
      refetch();
    } catch (err) {
      setActionError(err?.message || "Could not cancel appointment.");
    }
  }

  async function handleDeleteHistory(id) {
    setActionError("");
    try {
      await deleteHistory(id);
      refetch();
    } catch (err) {
      setActionError(err?.message || "Could not delete history record.");
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: "660px", maxHeight: "88vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <h3 className="modal-title" style={{ marginBottom: 4 }}>{patient.name}</h3>
            <p style={{ fontSize: 13, color: "var(--theme-text-muted)" }}>
              Age: {patient.age || "Unknown"} · Blood Group: {patient.bloodGroup || "N/A"} ·{" "}
              {patient.phone || "No phone"}
            </p>
          </div>
          <button
            type="button"
            className="emg3-btn"
            style={{ padding: "6px 12px", fontSize: 12.5 }}
            onClick={() => onBookAppointment(patient)}
          >
            + Book Appt
          </button>
        </div>

        <div className="doc-filters" style={{ margin: "16px 0 12px" }}>
          {[
            ["appointments", `Appointments (${appts.length})`],
            ["history", `History & SOS (${history.length + emergencies.length})`],
            ["orders", `Orders (${orders.length})`],
            ["prescribe", "+ Log Consult"],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`doc-filter-pill ${activeTab === key ? "active" : ""}`}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {actionError && <p className="appt-error" role="alert" style={{ marginBottom: 10 }}>{actionError}</p>}

        {loading && <p className="doc-loading" style={{ padding: 20 }}>⏳ Loading patient records...</p>}

        {!loading && error && (
          <div style={{ textAlign: "center", padding: 16 }}>
            <p className="appt-error" role="alert">{error}</p>
            <button type="button" className="hist-refresh-btn" onClick={refetch}>Retry</button>
          </div>
        )}

        {!loading && !error && activeTab === "appointments" && (
          appts.length === 0 ? (
            <p className="emg3-muted">No appointments found for {patient.name}.</p>
          ) : (
            <div className="doc-queue-list">
              {appts.map((a) => (
                <div key={a.id} className="doc-queue-row">
                  <div>
                    <div className="doc-queue-name">🩺 {a.doctor}</div>
                    <div className="doc-queue-time">
                      ⏰ {a.slot || a.time} · {a.status === "done" ? "Completed" : "Waiting"}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="appt-cancel-btn-sm"
                    onClick={() => handleCancelAppt(a.id)}
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )
        )}

        {!loading && !error && activeTab === "history" && (
          history.length === 0 && emergencies.length === 0 ? (
            <p className="emg3-muted">No clinical history or SOS records for {patient.name}.</p>
          ) : (
            <div className="hist-list">
              {history.map((item) => (
                <div key={`h-${item.id}`} className={`hist-item hist-item-${item.type || "consult"}`}>
                  <div>
                    <p className="hist-item-title">
                      {item.type === "sos"
                        ? item.title || "SOS Emergency Report"
                        : `Consultation with ${item.doctor}`}
                    </p>
                    <p className="hist-item-subtitle">
                      {item.type === "sos"
                        ? item.subtitle
                        : `${item.medicine || "Consultation"} — ${item.medicineDescription || ""}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="appt-cancel-btn-sm"
                    onClick={() => handleDeleteHistory(item.id)}
                  >
                    Delete
                  </button>
                </div>
              ))}
              {emergencies.map((emg) => (
                <div key={`e-${emg.id}`} className="hist-item hist-item-sos">
                  <div>
                    <p className="hist-item-title">🆘 {emg.emergencyType || "Emergency Dispatch"}</p>
                    <p className="hist-item-subtitle">
                      {emg.hospital || "Hospital"} · {emg.details || emg.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {!loading && !error && activeTab === "orders" && (
          orders.length === 0 ? (
            <p className="emg3-muted">No medicine orders found for {patient.name}.</p>
          ) : (
            <div className="med-orders-list">
              {orders.map((order) => (
                <div key={order.id} className="med-order-card">
                  <div style={{ fontWeight: 700 }}>
                    Order #{order.id} · ₹{order.total} · {order.status || "Confirmed"}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--theme-text-muted)", marginTop: 4 }}>
                    {(order.items || []).map((i) => `${i.name} (x${i.qty})`).join(", ")}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === "prescribe" && (
          <form onSubmit={handleAddNote}>
            <label className="auth-label" htmlFor="rec-doctor">Attending Doctor</label>
            <input
              id="rec-doctor"
              className="auth-input"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              required
            />

            <label className="auth-label" htmlFor="rec-medicine">Prescription / Diagnosis</label>
            <input
              id="rec-medicine"
              className="auth-input"
              placeholder="e.g. Paracetamol 500mg"
              value={medicine}
              onChange={(e) => setMedicine(e.target.value)}
              required
            />

            <label className="auth-label" htmlFor="rec-notes">Clinical Notes</label>
            <input
              id="rec-notes"
              className="auth-input"
              placeholder="Dosage instructions or follow-up plan"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <button type="submit" className="emg3-btn" disabled={savingNote}>
              {savingNote ? "Saving..." : "Save to Patient History"}
            </button>
          </form>
        )}

        <div style={{ marginTop: 18 }}>
          <button type="button" className="modal-cancel-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function PatientsPage() {
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useFetch(() => getPatients(), []);
  const [searchTerm, setSearchTerm] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [recordsPatient, setRecordsPatient] = useState(null);
  const [notice, setNotice] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const patients = useMemo(() => data || [], [data]);

  const filteredPatients = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    const list = patients.filter((patient) => {
      const nameMatches = (patient.name || "").toLowerCase().includes(term);
      const phoneMatches = String(patient.phone ?? "").includes(term);
      const groupMatches = !bloodGroup || patient.bloodGroup === bloodGroup;
      return (nameMatches || phoneMatches) && groupMatches;
    });

    return [...list].sort((first, second) => {
      if (sortBy === "age") {
        const firstAge = Number(first.age || Infinity);
        const secondAge = Number(second.age || Infinity);
        if (firstAge !== secondAge) return firstAge - secondAge;
      } else if (sortBy === "ageDesc") {
        const firstAge = Number(first.age || 0);
        const secondAge = Number(second.age || 0);
        if (firstAge !== secondAge) return secondAge - firstAge;
      }
      return (first.name || "").localeCompare(second.name || "");
    });
  }, [patients, debouncedSearch, bloodGroup, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / PATIENTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPatients = filteredPatients.slice(
    (safePage - 1) * PATIENTS_PAGE_SIZE,
    safePage * PATIENTS_PAGE_SIZE
  );

  function openDialog(mode, patient) {
    setNotice("");
    setDialog({ mode, patient });
  }

  function handleSaved(message) {
    setDialog(null);
    setNotice(message);
    refetch();
  }

  function handleBookAppointment(patient) {
    setRecordsPatient(null);
    navigate("/doctor-portal/appointments", {
      state: { selectedPatient: patient.name },
    });
  }

  return (
    <div className="page-container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ margin: "0 0 8px" }}>Registered Patients</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link
            to="/doctor-portal/register-patient"
            className="hist-refresh-btn"
            style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
          >
            📋 Full Registration Form
          </Link>
          <button type="button" className="emg3-btn" onClick={() => openDialog("add")}>
            + Add patient
          </button>
        </div>
      </div>

      {loading && <p role="status" className="doc-loading">⏳ Loading patients...</p>}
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
              placeholder="🔍 Search by name or phone..."
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setPage(1);
              }}
            />
            <select
              className="emg3-select"
              aria-label="Filter by blood group"
              value={bloodGroup}
              onChange={(event) => {
                setBloodGroup(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
            <select
              className="emg3-select"
              aria-label="Sort patients"
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setPage(1);
              }}
            >
              <option value="name">Name A–Z</option>
              <option value="age">Age (youngest first)</option>
              <option value="ageDesc">Age (oldest first)</option>
            </select>
          </div>

          {filteredPatients.length === 0 && (
            <div className="empty-state">
              <p>{patients.length ? "No patients match your filters." : "No patients registered yet."}</p>
            </div>
          )}

          <div className="card-list">
            {paginatedPatients.map((patient) => (
              <div key={patient.id} className="card patient-card">
                <div className="card-header">
                  <h3>{patient.name}</h3>
                  <span className="badge sky-badge">{patient.bloodGroup || "N/A"}</span>
                </div>
                <div className="card-body">
                  <p><strong>Age:</strong> {patient.age || "Unknown"}</p>
                  <p><strong>Phone:</strong> {patient.phone || "No contact"}</p>
                </div>
                <div className="emg3-controls" style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    className="doc-queue-action-btn"
                    onClick={() => setRecordsPatient(patient)}
                  >
                    📂 View Records
                  </button>
                  <button
                    type="button"
                    className="hist-refresh-btn"
                    onClick={() => handleBookAppointment(patient)}
                  >
                    📅 Book Appt
                  </button>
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

          {filteredPatients.length > PATIENTS_PAGE_SIZE && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 20 }}>
              <button
                type="button"
                className="doc-filter-pill"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Prev
              </button>
              <span style={{ fontWeight: 600, fontSize: 14 }}>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                className="doc-filter-pill"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {dialog && (
        <PatientDialog {...dialog} onCancel={() => setDialog(null)} onSaved={handleSaved} />
      )}
      {recordsPatient && (
        <PatientRecordsModal
          patient={recordsPatient}
          onClose={() => setRecordsPatient(null)}
          onBookAppointment={handleBookAppointment}
        />
      )}
      {notice && <div className="emg3-toast" role="status">{notice}</div>}
    </div>
  );
}

export default function DoctorPatientsPage() {
  const auth = useContext(AuthContext);
  const role = auth?.user?.role || readStoredUserRole();
  if (role !== "doctor") {
    return <Navigate to="/history" replace />;
  }
  return <PatientsPage />;
}
