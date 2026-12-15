import { useState, useMemo } from "react";
import { useFetch } from "../hooks/useFetch";
import { getDoctors } from "../services/doctorService";
import {
  getAppointments,
  createAppointment,
  deleteAppointment,
} from "../services/appointmentService";
import AppointmentList from "./AppointmentList";

const TIME_SLOTS = [
  "9:00 AM", "9:30 AM", "10:00 AM", "11:00 AM",
  "12:30 PM", "2:00 PM", "3:30 PM", "5:00 PM",
];

const inputStyle = {
  font: "inherit",
  padding: "10px 12px",
  border: "2.5px solid #0f172a",
  borderRadius: 12,
  background: "#fff",
  color: "#0f172a",
};

function chipStyle(active) {
  return {
    font: "inherit",
    fontWeight: 600,
    cursor: "pointer",
    padding: "6px 14px",
    borderRadius: 999,
    border: `2.5px solid ${active ? "#0f172a" : "#cbd5e1"}`,
    background: active ? "#0f172a" : "#fff",
    color: active ? "#fff" : "#0f172a",
  };
}

export default function AppointmentsPage({ username }) {
  const [selectedDoc, setSelectedDoc] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [docSearch, setDocSearch] = useState("");
  const [docSort, setDocSort] = useState("none");
  const [slotFilter, setSlotFilter] = useState("all");

  // Fetch doctors from JSON Server
  const {
    data: doctorsData,
    loading: doctorsLoading,
    error: doctorsError,
    refetch: refetchDoctors,
  } = useFetch(() => getDoctors(), []);

  // Fetch logged-in user's appointments from JSON Server
  const {
    data: appointmentsData,
    loading: appointmentsLoading,
    error: appointmentsError,
    refetch: refetchAppointments,
  } = useFetch(() => getAppointments({ patient: username }), [username]);

  const doctors = useMemo(() => doctorsData || [], [doctorsData]);
  const myAppts = useMemo(() => appointmentsData || [], [appointmentsData]);

  const activeDoc = selectedDoc || doctors[0]?.name || "";

  const existingApptWithDoc = useMemo(
    () => myAppts.find((a) => a.doctor === activeDoc),
    [myAppts, activeDoc]
  );

  const visibleDoctors = useMemo(() => {
    let list = doctors.filter((doc) =>
      doc.name.toLowerCase().includes(docSearch.toLowerCase())
    );
    if (docSort === "ratingHigh") {
      list = [...list].sort((a, b) => b.rating - a.rating);
    } else if (docSort === "ratingLow") {
      list = [...list].sort((a, b) => a.rating - b.rating);
    }
    return list;
  }, [doctors, docSearch, docSort]);

  const visibleSlots = useMemo(
    () =>
      TIME_SLOTS.filter(
        (slot) =>
          slotFilter === "all" ||
          (slotFilter === "am" && slot.includes("AM")) ||
          (slotFilter === "pm" && slot.includes("PM"))
      ),
    [slotFilter]
  );

  async function confirm() {
    if (!activeDoc || !selectedSlot || existingApptWithDoc || submitting) return;
    setError("");
    setSubmitting(true);

    const entry = {
      doctor: activeDoc,
      slot: selectedSlot,
      time: selectedSlot,
      patient: username,
      patientName: username,
      status: "waiting",
      bookedAt: Date.now(),
    };

    try {
      await createAppointment(entry);
      setSelectedSlot(null);
      setConfirmed(true);
      refetchAppointments();
      setTimeout(() => setConfirmed(false), 2500);
    } catch (err) {
      setError(err?.message || "Could not confirm appointment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelAppointment(doc) {
    const appointment = myAppts.find((a) => a.doctor === doc);
    if (!appointment || submitting) return;
    setError("");
    setSubmitting(true);

    try {
      await deleteAppointment(appointment.id);
      setSelectedSlot(null);
      refetchAppointments();
    } catch (err) {
      setError(err?.message || "Could not cancel appointment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="appt-page">
      <h2 className="appt-title">Book an Appointment</h2>
      <p style={{ color: "#64748b", marginBottom: 20 }}>
        Select a doctor and reserved time slot for tomorrow.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <input
          style={{ ...inputStyle, flex: 1, minWidth: 200, boxSizing: "border-box" }}
          value={docSearch}
          onChange={(e) => setDocSearch(e.target.value)}
          placeholder="Search doctor by name..."
          aria-label="Search doctor by name"
        />
        <select
          style={{ ...inputStyle, fontWeight: 600 }}
          value={docSort}
          onChange={(e) => setDocSort(e.target.value)}
          aria-label="Sort doctors by rating"
        >
          <option value="none">Sort: default</option>
          <option value="ratingHigh">Rating: Highest first</option>
          <option value="ratingLow">Rating: Lowest first</option>
        </select>
      </div>

      <p style={{ color: "#64748b", fontSize: 13, margin: "0 0 10px" }}>
        Showing {visibleDoctors.length} of {doctors.length} doctors
      </p>

      {doctorsLoading && (
        <p className="doc-loading">⏳ Loading doctors...</p>
      )}

      {!doctorsLoading && doctorsError && (
        <div style={{ padding: "24px", textAlign: "center" }}>
          <p className="appt-error">{doctorsError}</p>
          <button
            type="button"
            className="doc-call-btn"
            style={{ marginTop: 12 }}
            onClick={refetchDoctors}
          >
            Retry
          </button>
        </div>
      )}

      {!doctorsLoading && !doctorsError && visibleDoctors.length === 0 && (
        <p style={{ color: "#64748b" }}>No doctor found. Try another name.</p>
      )}

      {!doctorsLoading && !doctorsError && visibleDoctors.length > 0 && (
        <div className="appt-doctors">
          {visibleDoctors.map((doc) => (
            <button
              type="button"
              key={doc.id || doc.name}
              onClick={() => {
                setSelectedDoc(doc.name);
                setSelectedSlot(null);
                setError("");
                setConfirmed(false);
              }}
              className={`appt-doc-btn ${activeDoc === doc.name ? "selected" : ""}`}
            >
              {doc.name} · ⭐ {doc.rating.toFixed(1)}
              {myAppts.some((a) => a.doctor === doc.name) && " ✓"}
            </button>
          ))}
        </div>
      )}

      {!doctorsLoading && !doctorsError && activeDoc && (
        <div className="appt-slot-box">
          <p className="appt-slot-label">Available Slots for Tomorrow</p>

          {existingApptWithDoc ? (
            <>
              <div className="appt-existing-box">
                <div className="appt-existing-info">
                  <span className="appt-existing-icon">📅</span>
                  <div>
                    <p className="appt-existing-title">You already have a slot with {activeDoc}</p>
                    <p className="appt-existing-slot">{existingApptWithDoc.slot || existingApptWithDoc.time}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="appt-cancel-btn"
                  disabled={submitting}
                  onClick={() => cancelAppointment(activeDoc)}
                >
                  {submitting ? "Cancelling..." : "Cancel Appointment"}
                </button>
              </div>
              {error && <p className="appt-error" style={{ marginTop: 12 }}>{error}</p>}
            </>
          ) : (
            <>
              {confirmed && (
                <p className="appt-success" style={{ marginBottom: 12 }}>
                  ✅ Appointment confirmed with {activeDoc}!
                </p>
              )}

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                {[
                  ["all", "All slots"],
                  ["am", "Morning (AM)"],
                  ["pm", "Afternoon (PM)"],
                ].map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    style={chipStyle(slotFilter === key)}
                    onClick={() => {
                      setSlotFilter(key);
                      setSelectedSlot(null);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="appt-slots">
                {visibleSlots.map((slot) => (
                  <button
                    type="button"
                    key={slot}
                    onClick={() => {
                      setSelectedSlot(slot);
                      setError("");
                    }}
                    className={`appt-slot-btn ${selectedSlot === slot ? "selected" : ""}`}
                  >
                    {slot}
                  </button>
                ))}
              </div>

              {error && <p className="appt-error">{error}</p>}

              <button
                type="button"
                disabled={!selectedSlot || submitting}
                onClick={confirm}
                className={`appt-confirm-btn ${selectedSlot ? "enabled" : ""}`}
              >
                {submitting
                  ? "Confirming..."
                  : selectedSlot
                    ? `Confirm Slot (${selectedSlot}) with ${activeDoc}`
                    : "Select a time slot above"}
              </button>
            </>
          )}
        </div>
      )}

      {appointmentsLoading && (
        <p className="doc-loading">⏳ Loading your scheduled appointments...</p>
      )}

      {!appointmentsLoading && appointmentsError && (
        <div style={{ padding: "20px", textAlign: "center" }}>
          <p className="appt-error">{appointmentsError}</p>
          <button
            type="button"
            className="doc-call-btn"
            style={{ marginTop: 12 }}
            onClick={refetchAppointments}
          >
            Retry
          </button>
        </div>
      )}

      {!appointmentsLoading && !appointmentsError && (
        <AppointmentList appointments={myAppts} onCancel={cancelAppointment} />
      )}
    </div>
  );
}
