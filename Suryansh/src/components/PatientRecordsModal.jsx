import { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { getAppointments, deleteAppointment } from "../services/appointmentService";
import { getHistory, createHistory, deleteHistory } from "../services/historyService";
import { getOrders } from "../services/medicineService";
import { getEmergencies } from "../services/hospitalService";

/**
 * Lazy-loaded clinical records modal displaying a patient's appointments,
 * history, emergency dispatches, medicine orders, and inline consultation logger.
 */
export default function PatientRecordsModal({ patient, onClose, onBookAppointment }) {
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
