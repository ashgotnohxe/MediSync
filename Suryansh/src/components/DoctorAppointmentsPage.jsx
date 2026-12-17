import { useState, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import { getDoctors } from "../services/doctorService";
import { getPatients } from "../services/patientService";
import {
  getAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
} from "../services/appointmentService";
import { createHistory } from "../services/historyService";
import { TIME_SLOTS, normalizeName } from "../utils/doctorPortalHelpers";

export default function DoctorAppointmentsPage({ doctorName }) {
  const location = useLocation();
  const initialPatient = location.state?.selectedPatient || "";
  const initialDoctor = location.state?.selectedDoctor || doctorName || "";

  const [selectedPatient, setSelectedPatient] = useState(initialPatient);
  const [selectedDoc, setSelectedDoc] = useState(initialDoctor);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [docSearch, setDocSearch] = useState("");
  const [docSort, setDocSort] = useState("none");
  const [slotFilter, setSlotFilter] = useState("all");

  const [statusFilter, setStatusFilter] = useState("all");
  const [queuePatientFilter, setQueuePatientFilter] = useState("all");
  const [queueSearch, setQueueSearch] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [queueError, setQueueError] = useState("");
  const [confirmedMsg, setConfirmedMsg] = useState("");

  const [completingAppt, setCompletingAppt] = useState(null);
  const [rxMedicine, setRxMedicine] = useState("Paracetamol 500mg");
  const [rxNotes, setRxNotes] = useState("Take one tablet twice daily after food.");

  const debouncedDocSearch = useDebounce(docSearch, 250);
  const debouncedQueueSearch = useDebounce(queueSearch, 250);

  const {
    data: doctorsData,
    loading: doctorsLoading,
    error: doctorsError,
    refetch: refetchDoctors,
  } = useFetch(() => getDoctors(), []);

  const {
    data: patientsData,
    loading: patientsLoading,
    error: patientsError,
    refetch: refetchPatients,
  } = useFetch(() => getPatients(), []);

  const {
    data: appointmentsData,
    loading: appointmentsLoading,
    error: appointmentsError,
    refetch: refetchAppointments,
  } = useFetch(() => getAppointments(), []);

  const doctors = useMemo(() => doctorsData || [], [doctorsData]);
  const patients = useMemo(() => patientsData || [], [patientsData]);
  const appointments = useMemo(() => appointmentsData || [], [appointmentsData]);

  const activePatient = selectedPatient || patients[0]?.name || "";
  const matchedInitialDoc = doctors.find(
    (d) => normalizeName(d.name) === normalizeName(selectedDoc)
  );
  const activeDoc = matchedInitialDoc?.name || selectedDoc || doctors[0]?.name || "";

  const existingApptWithDoc = useMemo(
    () =>
      appointments.find(
        (a) =>
          normalizeName(a.patient || a.patientName) === normalizeName(activePatient) &&
          normalizeName(a.doctor) === normalizeName(activeDoc)
      ),
    [appointments, activePatient, activeDoc]
  );

  const visibleDoctors = useMemo(() => {
    const q = debouncedDocSearch.trim().toLowerCase();
    let list = doctors.filter(
      (doc) =>
        doc.name.toLowerCase().includes(q) ||
        (doc.specialty || "").toLowerCase().includes(q)
    );
    if (docSort === "ratingHigh") {
      list = [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (docSort === "ratingLow") {
      list = [...list].sort((a, b) => (a.rating || 0) - (b.rating || 0));
    } else if (docSort === "priceLow") {
      list = [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    }
    return list;
  }, [doctors, debouncedDocSearch, docSort]);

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

  const filteredAppointments = useMemo(() => {
    const q = debouncedQueueSearch.trim().toLowerCase();
    return [...appointments]
      .filter((appt) => {
        if (statusFilter === "waiting" && appt.status !== "waiting") return false;
        if (statusFilter === "done" && appt.status !== "done") return false;
        const pName = appt.patientName || appt.patient || "";
        if (
          queuePatientFilter !== "all" &&
          normalizeName(pName) !== normalizeName(queuePatientFilter)
        ) {
          return false;
        }
        if (q) {
          return (
            pName.toLowerCase().includes(q) ||
            (appt.doctor || "").toLowerCase().includes(q) ||
            (appt.slot || appt.time || "").toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === "waiting" && b.status !== "waiting") return -1;
        if (a.status !== "waiting" && b.status === "waiting") return 1;
        return (b.bookedAt || 0) - (a.bookedAt || 0);
      });
  }, [appointments, statusFilter, queuePatientFilter, debouncedQueueSearch]);

  async function handleConfirmBooking() {
    if (!activePatient || !activeDoc || !selectedSlot || existingApptWithDoc || submitting) {
      return;
    }
    setError("");
    setConfirmedMsg("");
    setSubmitting(true);

    const entry = {
      doctor: activeDoc,
      slot: selectedSlot,
      time: selectedSlot,
      patient: activePatient,
      patientName: activePatient,
      status: "waiting",
      bookedAt: Date.now(),
    };

    try {
      await createAppointment(entry);
      setSelectedSlot(null);
      setConfirmedMsg(`✅ Appointment confirmed for ${activePatient} with ${activeDoc} at ${entry.slot}!`);
      refetchAppointments();
    } catch (err) {
      setError(err?.message || "Could not book appointment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelAppointment(appointment) {
    if (!appointment || submitting || busyId !== null) return;
    setError("");
    setQueueError("");
    setBusyId(appointment.id);

    try {
      await deleteAppointment(appointment.id);
      setSelectedSlot(null);
      refetchAppointments();
    } catch (err) {
      const msg = err?.message || "Could not cancel appointment. Please try again.";
      setError(msg);
      setQueueError(msg);
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkDone(appointment) {
    if (!appointment || busyId !== null) return;
    setQueueError("");
    setBusyId(appointment.id);

    try {
      await updateAppointment(appointment.id, { status: "done" });
      refetchAppointments();
    } catch (err) {
      setQueueError(err?.message || "Could not update appointment status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCompleteWithRx(event) {
    event.preventDefault();
    if (!completingAppt || busyId !== null) return;
    setQueueError("");
    setBusyId(completingAppt.id);

    const pName = completingAppt.patientName || completingAppt.patient || "Patient";
    try {
      await updateAppointment(completingAppt.id, { status: "done" });
      await createHistory({
        username: pName,
        type: "consult",
        date: new Date().toLocaleDateString(),
        doctor: completingAppt.doctor || doctorName || "Dr. Staff",
        duration: "10:00",
        medicine: rxMedicine.trim() || "General Consultation",
        medicineDescription: rxNotes.trim() || "Consultation completed in doctor portal.",
        medicineOrdered: false,
        time: Date.now(),
      });
      setCompletingAppt(null);
      setConfirmedMsg(`✅ Completed consult and saved prescription for ${pName}.`);
      refetchAppointments();
    } catch (err) {
      setQueueError(err?.message || "Could not complete consultation.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="appt-page">
      <h2 className="appt-title">Appointments &amp; Consultation Queue</h2>
      <p style={{ color: "var(--theme-text-muted)", marginBottom: 20 }}>
        Book patient appointments, prevent duplicate doctor slots, and manage the live OPD queue.
      </p>

      <div className="emg3-card" style={{ marginBottom: 28 }}>
        <h3 className="doc-section-heading" style={{ marginTop: 0 }}>
          📅 Book Appointment for a Patient
        </h3>

        <div style={{ marginBottom: 16 }}>
          <label className="auth-label" htmlFor="appt-patient-select">
            Select Patient
          </label>
          {patientsLoading && <p className="doc-loading" style={{ padding: "8px 0" }}>Loading patients...</p>}
          {!patientsLoading && patientsError && (
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <span className="appt-error" role="alert">{patientsError}</span>
              <button type="button" className="hist-refresh-btn" onClick={refetchPatients}>
                Retry Patients
              </button>
            </div>
          )}
          {!patientsLoading && !patientsError && (
            <select
              id="appt-patient-select"
              className="emg3-select"
              style={{ width: "100%" }}
              value={activePatient}
              onChange={(e) => {
                setSelectedPatient(e.target.value);
                setSelectedSlot(null);
                setError("");
                setConfirmedMsg("");
              }}
            >
              {patients.length === 0 && <option value="">No registered patients</option>}
              {patients.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} ({p.bloodGroup || "N/A"} · Age {p.age || "—"})
                </option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
          <input
            className="emg3-input emg3-search"
            value={docSearch}
            onChange={(e) => setDocSearch(e.target.value)}
            placeholder="Search doctor by name or specialty..."
            aria-label="Search doctor by name"
          />
          <select
            className="emg3-select"
            value={docSort}
            onChange={(e) => setDocSort(e.target.value)}
            aria-label="Sort doctors"
          >
            <option value="none">Sort: Default</option>
            <option value="ratingHigh">Rating: Highest first</option>
            <option value="ratingLow">Rating: Lowest first</option>
            <option value="priceLow">Fee: Lowest first</option>
          </select>
        </div>

        {doctorsLoading && <p className="doc-loading">⏳ Loading doctors...</p>}

        {!doctorsLoading && doctorsError && (
          <div style={{ padding: "16px", textAlign: "center" }}>
            <p className="appt-error" role="alert">{doctorsError}</p>
            <button type="button" className="doc-call-btn" style={{ marginTop: 10 }} onClick={refetchDoctors}>
              Retry Doctors
            </button>
          </div>
        )}

        {!doctorsLoading && !doctorsError && visibleDoctors.length === 0 && (
          <p style={{ color: "var(--theme-text-muted)" }}>No doctor found. Try another search.</p>
        )}

        {!doctorsLoading && !doctorsError && visibleDoctors.length > 0 && (
          <div className="appt-doctors" style={{ maxHeight: 210, overflowY: "auto", paddingRight: 4 }}>
            {visibleDoctors.map((doc) => {
              const hasDuplicate = appointments.some(
                (a) =>
                  normalizeName(a.patient || a.patientName) === normalizeName(activePatient) &&
                  normalizeName(a.doctor) === normalizeName(doc.name)
              );
              return (
                <button
                  type="button"
                  key={doc.id || doc.name}
                  onClick={() => {
                    setSelectedDoc(doc.name);
                    setSelectedSlot(null);
                    setError("");
                    setConfirmedMsg("");
                  }}
                  className={`appt-doc-btn ${normalizeName(activeDoc) === normalizeName(doc.name) ? "selected" : ""}`}
                >
                  {doc.name} · ⭐ {Number(doc.rating || 0).toFixed(1)}
                  {hasDuplicate && " ✓"}
                </button>
              );
            })}
          </div>
        )}

        {!doctorsLoading && !doctorsError && activeDoc && activePatient && (
          <div className="appt-slot-box" style={{ marginTop: 16 }}>
            <p className="appt-slot-label">
              Available Slots for {activePatient} with {activeDoc}
            </p>

            {existingApptWithDoc ? (
              <>
                <div className="appt-existing-box">
                  <div className="appt-existing-info">
                    <span className="appt-existing-icon">📅</span>
                    <div>
                      <p className="appt-existing-title">
                        {activePatient} already has an appointment with {activeDoc}
                      </p>
                      <p className="appt-existing-slot">
                        Slot: {existingApptWithDoc.slot || existingApptWithDoc.time} · Status:{" "}
                        {existingApptWithDoc.status === "done" ? "Completed" : "Waiting"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="appt-cancel-btn"
                    disabled={busyId === existingApptWithDoc.id}
                    onClick={() => handleCancelAppointment(existingApptWithDoc)}
                  >
                    {busyId === existingApptWithDoc.id ? "Cancelling..." : "Cancel Appointment"}
                  </button>
                </div>
                {error && <p className="appt-error" role="alert" style={{ marginTop: 10 }}>{error}</p>}
              </>
            ) : (
              <>
                {confirmedMsg && (
                  <p className="appt-success" role="status" style={{ marginBottom: 12 }}>
                    {confirmedMsg}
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
                      className={`doc-filter-pill ${slotFilter === key ? "active" : ""}`}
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

                {error && <p className="appt-error" role="alert">{error}</p>}

                <button
                  type="button"
                  disabled={!selectedSlot || submitting}
                  onClick={handleConfirmBooking}
                  className={`appt-confirm-btn ${selectedSlot ? "enabled" : ""}`}
                >
                  {submitting
                    ? "Confirming..."
                    : selectedSlot
                      ? `Confirm Slot (${selectedSlot}) for ${activePatient}`
                      : "Select a time slot above"}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
        <h3 className="doc-section-heading" style={{ margin: 0 }}>
          All Patient Appointments ({filteredAppointments.length})
        </h3>
        <button type="button" className="hist-refresh-btn" onClick={refetchAppointments} disabled={appointmentsLoading}>
          🔄 Refresh Queue
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        {[
          ["all", "All"],
          ["waiting", "Waiting"],
          ["done", "Completed"],
        ].map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={`doc-filter-pill ${statusFilter === key ? "active" : ""}`}
            onClick={() => setStatusFilter(key)}
          >
            {label}
          </button>
        ))}

        <select
          className="emg3-select"
          aria-label="Filter appointments by patient"
          value={queuePatientFilter}
          onChange={(e) => setQueuePatientFilter(e.target.value)}
        >
          <option value="all">All patients</option>
          {patients.map((p) => (
            <option key={p.id} value={p.name}>{p.name}</option>
          ))}
        </select>

        <input
          className="emg3-input emg3-search"
          type="search"
          aria-label="Search appointments"
          placeholder="Search patient, doctor, or slot..."
          value={queueSearch}
          onChange={(e) => setQueueSearch(e.target.value)}
        />
      </div>

      {queueError && <p className="appt-error" role="alert" style={{ marginBottom: 12 }}>{queueError}</p>}

      {appointmentsLoading && (
        <p className="doc-loading" role="status">⏳ Loading appointments queue...</p>
      )}

      {!appointmentsLoading && appointmentsError && (
        <div className="empty-state" style={{ padding: 24 }}>
          <p className="appt-error" role="alert">{appointmentsError}</p>
          <button type="button" className="doc-call-btn" style={{ marginTop: 12 }} onClick={refetchAppointments}>
            Retry
          </button>
        </div>
      )}

      {!appointmentsLoading && !appointmentsError && filteredAppointments.length === 0 && (
        <div className="doc-empty-queue">
          No appointments match your current filters.
        </div>
      )}

      {!appointmentsLoading && !appointmentsError && filteredAppointments.length > 0 && (
        <div className="doc-queue-list">
          {filteredAppointments.map((appt) => {
            const pName = appt.patientName || appt.patient || "Patient";
            const isBusy = busyId === appt.id;
            return (
              <div key={appt.id} className="doc-queue-row" style={{ flexWrap: "wrap", gap: 12 }}>
                <div className="doc-queue-left">
                  <div className="doc-queue-avatar">👤</div>
                  <div>
                    <div className="doc-queue-name">
                      {pName}{" "}
                      <span style={{ fontWeight: 500, fontSize: 13, color: "var(--theme-text-muted)" }}>
                        with {appt.doctor}
                      </span>
                    </div>
                    <div className="doc-queue-time">
                      ⏰ {appt.slot || appt.time || "Today"}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  {appt.status === "waiting" ? (
                    <>
                      <button
                        type="button"
                        className="doc-queue-action-btn"
                        disabled={isBusy}
                        onClick={() => handleMarkDone(appt)}
                      >
                        {isBusy ? "Updating..." : "Mark Done"}
                      </button>
                      <button
                        type="button"
                        className="hist-refresh-btn"
                        disabled={isBusy}
                        onClick={() => setCompletingAppt(appt)}
                      >
                        💊 Complete &amp; Rx
                      </button>
                    </>
                  ) : (
                    <span className="doc-queue-done-badge">✅ Completed</span>
                  )}

                  <button
                    type="button"
                    className="appt-cancel-btn-sm"
                    disabled={isBusy}
                    onClick={() => handleCancelAppointment(appt)}
                  >
                    {isBusy ? "..." : "Cancel"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {completingAppt && (
        <div className="modal-overlay" onClick={() => busyId === null && setCompletingAppt(null)}>
          <div className="modal-box" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Complete Consult &amp; Prescribe</h3>
            <p style={{ color: "var(--theme-text-muted)", fontSize: 13, marginBottom: 14 }}>
              Patient: <strong>{completingAppt.patientName || completingAppt.patient}</strong> ·{" "}
              {completingAppt.doctor} ({completingAppt.slot || completingAppt.time})
            </p>
            <form onSubmit={handleCompleteWithRx}>
              <label className="auth-label" htmlFor="rx-med-input">Prescribed Medicine</label>
              <input
                id="rx-med-input"
                className="auth-input"
                value={rxMedicine}
                onChange={(e) => setRxMedicine(e.target.value)}
                required
              />

              <label className="auth-label" htmlFor="rx-notes-input">Dosage / Clinical Notes</label>
              <input
                id="rx-notes-input"
                className="auth-input"
                value={rxNotes}
                onChange={(e) => setRxNotes(e.target.value)}
                required
              />

              <div className="emg3-controls" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className="hist-refresh-btn"
                  disabled={busyId !== null}
                  onClick={() => setCompletingAppt(null)}
                >
                  Close
                </button>
                <button type="submit" className="emg3-btn" disabled={busyId !== null}>
                  {busyId !== null ? "Saving..." : "Save Prescription & Complete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
