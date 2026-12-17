import { useState, useMemo, useCallback, memo, lazy, Suspense } from "react";
import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { getAppointments, updateAppointment, deleteAppointment } from "../services/appointmentService";
import { getPatients } from "../services/patientService";
import { getDoctors } from "../services/doctorService";
import { getBeds, getEmergencies } from "../services/hospitalService";
import { getOrders } from "../services/medicineService";
import { getHistory } from "../services/historyService";
import Layout from "./Layout";
import ErrorBoundary from "./common/ErrorBoundary";

// Route-level code splitting for Doctor Portal sections
const DoctorAppointmentsPage = lazy(() => import("./DoctorAppointmentsPage"));
const DoctorPatientsPage = lazy(() => import("./DoctorPatientsPage"));
const DoctorBedsPage = lazy(() => import("./DoctorBedsPage"));
const DoctorDirectoryPage = lazy(() => import("./DoctorDirectoryPage"));
const DoctorMedicinesPage = lazy(() => import("./DoctorMedicinesPage"));
const DoctorHistoryPage = lazy(() => import("./DoctorHistoryPage"));
const RegisterPatientPage = lazy(() => import("./RegisterPatientPage"));

const StatCard = memo(function StatCard({ icon, value, label, accentClass, to }) {
  const card = (
    <div className="doc-stat-card">
      <div className="doc-stat-icon">{icon}</div>
      <div className={`doc-stat-val ${accentClass}`}>{value}</div>
      <div className="doc-stat-label">{label}</div>
    </div>
  );

  if (!to) return card;
  return (
    <Link to={to} style={{ textDecoration: "none", color: "inherit" }}>
      {card}
    </Link>
  );
});

const QueueRow = memo(function QueueRow({ appt, onComplete, onCancel, busy }) {
  const patientName = appt.patientName || appt.patient || "Patient";
  const time = appt.time || appt.slot || "Today";

  return (
    <div className="doc-queue-row" style={{ flexWrap: "wrap", gap: 10 }}>
      <div className="doc-queue-left">
        <div className="doc-queue-avatar">👤</div>
        <div>
          <div className="doc-queue-name">
            {patientName}{" "}
            <span style={{ fontWeight: 500, fontSize: 13, color: "var(--theme-text-muted)" }}>
              · {appt.doctor}
            </span>
          </div>
          <div className="doc-queue-time">⏰ {time}</div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {appt.status === "waiting" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onComplete(appt.id)}
            className="doc-queue-action-btn"
          >
            {busy ? "Updating..." : "Complete Consult"}
          </button>
        ) : (
          <span className="doc-queue-done-badge">✅ Completed</span>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => onCancel(appt.id)}
          className="appt-cancel-btn-sm"
        >
          Cancel
        </button>
      </div>
    </div>
  );
});

export function DoctorDashboard({ doctorName }) {
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  const { data, loading, error, refetch } = useFetch(async () => {
    const [appointments, patients, doctors, beds, orders, history, emergencies] = await Promise.all([
      getAppointments(),
      getPatients(),
      getDoctors(),
      getBeds(),
      getOrders(),
      getHistory(),
      getEmergencies().catch(() => []),
    ]);

    return {
      appointments: appointments || [],
      patients: patients || [],
      doctors: doctors || [],
      beds: beds || [],
      orders: orders || [],
      history: history || [],
      emergencies: emergencies || [],
    };
  }, []);

  const appointments = useMemo(() => data?.appointments || [], [data]);
  const patients = useMemo(() => data?.patients || [], [data]);
  const doctors = useMemo(() => data?.doctors || [], [data]);
  const beds = useMemo(() => data?.beds || [], [data]);
  const orders = useMemo(() => data?.orders || [], [data]);
  const history = useMemo(() => data?.history || [], [data]);
  const emergencies = useMemo(() => data?.emergencies || [], [data]);

  const waiting = useMemo(
    () => appointments.filter((a) => a.status === "waiting"),
    [appointments]
  );
  const completedCount = appointments.length - waiting.length;
  const freeBeds = useMemo(
    () => beds.reduce((sum, b) => sum + Number(b.available ?? b.beds ?? 0), 0),
    [beds]
  );
  const totalBeds = useMemo(
    () => beds.reduce((sum, b) => sum + Number(b.total ?? b.totalBeds ?? 0), 0),
    [beds]
  );
  const sosCount = useMemo(
    () => emergencies.length + history.filter((h) => h.type === "sos").length,
    [emergencies, history]
  );

  const handleComplete = useCallback(
    async (id) => {
      if (busyId !== null) return;
      setBusyId(id);
      setActionError("");
      try {
        await updateAppointment(id, { status: "done" });
        refetch();
      } catch (err) {
        setActionError(err?.message || "Could not update appointment.");
      } finally {
        setBusyId(null);
      }
    },
    [busyId, refetch]
  );

  const handleCancel = useCallback(
    async (id) => {
      if (busyId !== null) return;
      setBusyId(id);
      setActionError("");
      try {
        await deleteAppointment(id);
        refetch();
      } catch (err) {
        setActionError(err?.message || "Could not cancel appointment.");
      } finally {
        setBusyId(null);
      }
    },
    [busyId, refetch]
  );

  return (
    <div>
      <div className="doc-profile-banner" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div className="doc-profile-avatar">🩺</div>
          <div>
            <div className="doc-profile-name">{doctorName || "Dr. Staff"}</div>
            <div className="doc-profile-spec">
              Senior Consultant · MediSync Hospital Dashboard
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to="/doctor-portal/appointments" className="doc-queue-action-btn" style={{ textDecoration: "none" }}>
            📅 Book Appt
          </Link>
          <Link to="/doctor-portal/register-patient" className="hist-refresh-btn" style={{ textDecoration: "none" }}>
            + Register Patient
          </Link>
          <button type="button" className="hist-refresh-btn" onClick={refetch} disabled={loading}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {loading && <p className="doc-loading" role="status">⏳ Loading live hospital dashboard...</p>}

      {!loading && error && (
        <div className="empty-state" style={{ padding: 28 }}>
          <p className="appt-error" role="alert">Could not load dashboard data. {error}</p>
          <button type="button" className="doc-call-btn" style={{ marginTop: 12 }} onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="doc-stats-grid">
            <StatCard
              icon="📅"
              value={appointments.length}
              label="Total Appts"
              accentClass="text-blue"
              to="/doctor-portal/appointments"
            />
            <StatCard
              icon="⏳"
              value={waiting.length}
              label="Waiting in Queue"
              accentClass="text-pink"
              to="/doctor-portal/appointments"
            />
            <StatCard
              icon="✅"
              value={completedCount}
              label="Completed"
              accentClass="text-green"
              to="/doctor-portal/appointments"
            />
            <StatCard
              icon="👥"
              value={patients.length}
              label="Registered Patients"
              accentClass="text-blue"
              to="/doctor-portal/patients"
            />
            <StatCard
              icon="🛏️"
              value={`${freeBeds}/${totalBeds}`}
              label="Beds Available"
              accentClass="text-green"
              to="/doctor-portal/beds"
            />
            <StatCard
              icon="💊"
              value={orders.length}
              label={`Pharmacy Orders · ${sosCount} SOS`}
              accentClass="text-pink"
              to="/doctor-portal/medicines"
            />
          </div>

          {actionError && <p className="appt-error" role="alert" style={{ marginBottom: 12 }}>{actionError}</p>}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 className="doc-section-heading" style={{ margin: 0 }}>
              Next Patients in Queue ({waiting.length})
            </h3>
            <Link to="/doctor-portal/appointments" style={{ color: "#0284c7", fontWeight: 600, fontSize: 13, textDecoration: "none" }}>
              Manage All Appointments →
            </Link>
          </div>

          <div className="doc-queue-list" style={{ marginBottom: 28 }}>
            {waiting.length === 0 ? (
              <div className="doc-empty-queue">
                No patients waiting in queue right now.
              </div>
            ) : (
              waiting.slice(0, 4).map((appt) => (
                <QueueRow
                  key={appt.id}
                  appt={appt}
                  busy={busyId === appt.id}
                  onComplete={handleComplete}
                  onCancel={handleCancel}
                />
              ))
            )}
          </div>

          <div className="doc-overview-grid">
            <div className="emg3-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>👥 Patients ({patients.length})</h4>
                <Link to="/doctor-portal/patients" style={{ color: "#0284c7", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
                  View All →
                </Link>
              </div>
              {patients.length === 0 ? (
                <p className="emg3-muted">No patients registered.</p>
              ) : (
                patients.slice(0, 4).map((p) => (
                  <div key={p.id} className="emg3-row">
                    <div>
                      <strong>{p.name}</strong>
                      <small>Age {p.age || "—"} · {p.phone || "No phone"}</small>
                    </div>
                    <span className="badge sky-badge">{p.bloodGroup || "N/A"}</span>
                  </div>
                ))
              )}
            </div>

            <div className="emg3-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>🩺 Doctors Network ({doctors.length})</h4>
                <Link to="/doctor-portal/directory" style={{ color: "#0284c7", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
                  Directory →
                </Link>
              </div>
              {doctors.slice(0, 4).map((doc) => (
                <div key={doc.id} className="emg3-row">
                  <div>
                    <strong>{doc.name}</strong>
                    <small>{doc.specialty} · {doc.experience}</small>
                  </div>
                  <span className="badge blue-badge">⭐ {doc.rating}</span>
                </div>
              ))}
            </div>

            <div className="emg3-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>🏥 Live Beds &amp; SOS ({sosCount})</h4>
                <Link to="/doctor-portal/beds" style={{ color: "#0284c7", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
                  Manage Beds →
                </Link>
              </div>
              {beds.slice(0, 4).map((b) => {
                const avail = Number(b.available ?? b.beds ?? 0);
                const tot = Number(b.total ?? b.totalBeds ?? 0);
                return (
                  <div key={b.id} className="emg3-row">
                    <div>
                      <strong>{b.name}</strong>
                      <small>{b.type || "Hospital Ward"}</small>
                    </div>
                    <span className={`badge ${avail <= 3 ? "red-badge" : "sky-badge"}`}>
                      {avail} / {tot} free
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="emg3-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>📜 Orders &amp; Clinical Logs</h4>
                <Link to="/doctor-portal/history" style={{ color: "#0284c7", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
                  Full History →
                </Link>
              </div>
              {orders.slice(0, 2).map((o) => (
                <div key={`ord-${o.id}`} className="emg3-row">
                  <div>
                    <strong>💊 Order #{o.id} · {o.username}</strong>
                    <small>₹{o.total} · {o.status || "Confirmed"}</small>
                  </div>
                  <Link to="/doctor-portal/medicines" style={{ color: "#0284c7", fontSize: 12, fontWeight: 600, textDecoration: "none" }}>
                    Manage
                  </Link>
                </div>
              ))}
              {history.slice(0, 2).map((h) => (
                <div key={`hist-${h.id}`} className="emg3-row">
                  <div>
                    <strong>{h.type === "sos" ? "🆘" : "🩺"} {h.username}</strong>
                    <small>{h.type === "sos" ? h.title : `${h.doctor} · ${h.medicine}`}</small>
                  </div>
                  <span className="badge sky-badge">{h.type || "consult"}</span>
                </div>
              ))}
              {orders.length === 0 && history.length === 0 && (
                <p className="emg3-muted">No recent orders or clinical logs.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DoctorApp({ doctorName, onLogout }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="doc-loading" role="status">Loading portal section...</div>}>
        <Routes>
          <Route element={<Layout doctorName={doctorName} onLogout={onLogout} />}>
            <Route index element={<DoctorDashboard doctorName={doctorName} />} />
            <Route path="appointments" element={<DoctorAppointmentsPage doctorName={doctorName} />} />
            <Route path="patients" element={<DoctorPatientsPage />} />
            <Route path="beds" element={<DoctorBedsPage />} />
            <Route path="register-patient" element={<RegisterPatientPage />} />
            <Route path="directory" element={<DoctorDirectoryPage />} />
            <Route path="medicines" element={<DoctorMedicinesPage />} />
            <Route path="history" element={<DoctorHistoryPage doctorName={doctorName} />} />
            <Route path="*" element={<Navigate to="/doctor-portal" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
