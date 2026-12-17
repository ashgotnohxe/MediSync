import { useState, useMemo } from "react";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import { getHistory, createHistory, deleteHistory } from "../services/historyService";
import { getAppointments, deleteAppointment } from "../services/appointmentService";
import { getOrders, deleteOrder } from "../services/medicineService";
import { getEmergencies, deleteEmergency } from "../services/hospitalService";
import { getPatients } from "../services/patientService";
import { normalizeName } from "../utils/doctorPortalHelpers";

const HISTORY_TABS = [
  { id: "all", label: "All" },
  { id: "consult", label: "Consultations" },
  { id: "appointment", label: "Appointments" },
  { id: "medicine", label: "Medicines" },
  { id: "sos", label: "SOS" },
];

const HISTORY_PAGE_SIZE = 8;

export default function DoctorHistoryPage({ doctorName }) {
  const [selectedPatient, setSelectedPatient] = useState("all");
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [page, setPage] = useState(1);

  const [showAddForm, setShowAddForm] = useState(false);
  const [formPatient, setFormPatient] = useState("");
  const [formType, setFormType] = useState("consult");
  const [formMedicine, setFormMedicine] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletingKey, setDeletingKey] = useState(null);
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  const { data, loading, error, refetch } = useFetch(async () => {
    const [history, appts, orders, emergencies, patients] = await Promise.all([
      getHistory(),
      getAppointments(),
      getOrders(),
      getEmergencies().catch(() => []),
      getPatients(),
    ]);
    return {
      history: history || [],
      appts: appts || [],
      orders: orders || [],
      emergencies: emergencies || [],
      patients: patients || [],
    };
  }, []);

  const patients = useMemo(() => data?.patients || [], [data]);
  const activeFormPatient = formPatient || patients[0]?.name || "";

  const historyItems = useMemo(() => {
    const history = data?.history || [];
    const appts = data?.appts || [];
    const orders = data?.orders || [];
    const emergencies = data?.emergencies || [];

    const historyEntries = history.map((record) => {
      if (record.type === "sos") {
        return {
          id: record.id,
          source: "history",
          type: "sos",
          patientName: record.username || "Guest",
          title: `${record.username || "Patient"} · ${record.title || record.reason || "SOS Alert"}`,
          subtitle: record.subtitle || "Emergency alert sent to nearby hospitals",
          time: record.time || 0,
        };
      }
      return {
        id: record.id,
        source: "history",
        type: "consult",
        patientName: record.username || "Patient",
        title: `${record.username || "Patient"} · Consultation with ${record.doctor || doctorName || "Doctor"}`,
        subtitle: `Rx: ${record.medicine || "Consultation"} (${record.duration || "5:00"})${record.medicineDescription ? ` — ${record.medicineDescription}` : ""}`,
        time: record.time || 0,
      };
    });

    const emergencyEntries = emergencies.map((emg) => ({
      id: emg.id,
      source: "emergency",
      type: "sos",
      patientName: emg.username || "Guest",
      title: `${emg.username || "Patient"} · ${emg.emergencyType || "Emergency SOS"}`,
      subtitle: `${emg.hospital || "Hospital"} · ${emg.details || emg.status || "Dispatched"}`,
      time: emg.time || 0,
    }));

    const apptEntries = appts.map((a) => {
      const pName = a.patientName || a.patient || "Patient";
      const dName = a.doctor?.startsWith("Dr.") ? a.doctor : `Dr. ${a.doctor}`;
      return {
        id: a.id,
        source: "appointment",
        type: "appointment",
        patientName: pName,
        title: `${pName} · Appointment with ${dName}`,
        subtitle: `Slot: ${a.slot || a.time} · Status: ${a.status === "done" ? "Completed" : "Waiting"}`,
        time: a.bookedAt || (typeof a.time === "number" ? a.time : 0),
      };
    });

    const orderEntries = orders.map((o) => ({
      id: o.id,
      source: "order",
      type: "medicine",
      patientName: o.username || "Patient",
      title: `${o.username || "Patient"} · Medicine Order (${o.items ? o.items.length : 1} items)`,
      subtitle: `Total: ₹${o.total} · Status: ${o.status || "Confirmed"}`,
      time: o.placedAt || 0,
    }));

    return [...historyEntries, ...emergencyEntries, ...apptEntries, ...orderEntries];
  }, [data, doctorName]);

  const visibleItems = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return historyItems
      .filter((item) => activeTab === "all" || item.type === activeTab)
      .filter(
        (item) =>
          selectedPatient === "all" ||
          normalizeName(item.patientName) === normalizeName(selectedPatient)
      )
      .filter(
        (item) =>
          q === "" ||
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.patientName.toLowerCase().includes(q)
      )
      .sort((a, b) => (sortOrder === "newest" ? b.time - a.time : a.time - b.time));
  }, [historyItems, activeTab, selectedPatient, debouncedSearch, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / HISTORY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = visibleItems.slice(
    (safePage - 1) * HISTORY_PAGE_SIZE,
    safePage * HISTORY_PAGE_SIZE
  );

  async function handleAddRecord(event) {
    event.preventDefault();
    if (!activeFormPatient || !formMedicine.trim() || saving) return;

    setSaving(true);
    setActionError("");
    setFeedback("");

    const payload =
      formType === "sos"
        ? {
            username: activeFormPatient,
            type: "sos",
            title: formMedicine.trim(),
            subtitle: formNotes.trim() || "Emergency SOS logged by hospital staff",
            date: new Date().toLocaleDateString(),
            time: Date.now(),
          }
        : {
            username: activeFormPatient,
            type: "consult",
            date: new Date().toLocaleDateString(),
            doctor: doctorName || "Dr. Staff",
            duration: "10:00",
            medicine: formMedicine.trim(),
            medicineDescription: formNotes.trim() || "Consultation completed in Doctor Portal.",
            medicineOrdered: false,
            time: Date.now(),
          };

    try {
      await createHistory(payload);
      setFormMedicine("");
      setFormNotes("");
      setShowAddForm(false);
      setFeedback(`✅ Clinical record saved for ${activeFormPatient}.`);
      refetch();
    } catch (err) {
      setActionError(err?.message || "Could not save clinical record.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteItem(item) {
    if (item.id == null || deletingKey) return;
    const key = `${item.source}-${item.id}`;
    setDeletingKey(key);
    setActionError("");

    try {
      if (item.source === "history") {
        await deleteHistory(item.id);
      } else if (item.source === "emergency") {
        await deleteEmergency(item.id);
      } else if (item.source === "appointment") {
        await deleteAppointment(item.id);
      } else if (item.source === "order") {
        await deleteOrder(item.id);
      }
      refetch();
    } catch (err) {
      setActionError(err?.message || "Could not delete record.");
    } finally {
      setDeletingKey(null);
    }
  }

  return (
    <div className="hist-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
        <div>
          <h2 className="hist-section-title" style={{ margin: 0, fontSize: 24 }}>
            Patient Clinical History &amp; Logs
          </h2>
          <p style={{ color: "var(--theme-text-muted)", fontSize: 14, marginTop: 4 }}>
            Review consultations, appointments, pharmacy orders, and emergency SOS events across patients
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="emg3-btn"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            {showAddForm ? "Close Form" : "+ Log Clinical Record"}
          </button>
          <button type="button" onClick={refetch} className="hist-refresh-btn" disabled={loading}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {feedback && <p className="appt-success" role="status" style={{ marginBottom: 14 }}>{feedback}</p>}
      {actionError && <p className="appt-error" role="alert" style={{ marginBottom: 14 }}>{actionError}</p>}

      {showAddForm && (
        <div className="emg3-card" style={{ marginBottom: 20 }}>
          <h3 className="doc-section-heading" style={{ marginTop: 0 }}>Log Consultation / Emergency Record</h3>
          <form className="emg3-form" onSubmit={handleAddRecord}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="emg3-field">
                <label htmlFor="hist-form-patient">Patient</label>
                <select
                  id="hist-form-patient"
                  className="emg3-select"
                  value={activeFormPatient}
                  onChange={(e) => setFormPatient(e.target.value)}
                >
                  {patients.length === 0 && <option value="">No patients available</option>}
                  {patients.map((p) => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="emg3-field">
                <label htmlFor="hist-form-type">Record Type</label>
                <select
                  id="hist-form-type"
                  className="emg3-select"
                  value={formType}
                  onChange={(e) => setFormType(e.target.value)}
                >
                  <option value="consult">Consultation / Prescription</option>
                  <option value="sos">Emergency SOS Log</option>
                </select>
              </div>
            </div>

            <div className="emg3-field">
              <label htmlFor="hist-form-title">
                {formType === "sos" ? "Emergency Title" : "Prescribed Medicine / Diagnosis"}
              </label>
              <input
                id="hist-form-title"
                className="emg3-input"
                placeholder={formType === "sos" ? "e.g. Cardiac ER Admission" : "e.g. Azithromycin 500mg"}
                value={formMedicine}
                onChange={(e) => setFormMedicine(e.target.value)}
                required
              />
            </div>

            <div className="emg3-field">
              <label htmlFor="hist-form-notes">Clinical Notes</label>
              <input
                id="hist-form-notes"
                className="emg3-input"
                placeholder="Dosage instructions or observation notes..."
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="emg3-btn" disabled={saving || !activeFormPatient}>
              {saving ? "Saving..." : "Save Record"}
            </button>
          </form>
        </div>
      )}

      <div className="doc-filters" style={{ marginBottom: 12 }}>
        {HISTORY_TABS.map((t) => (
          <button
            type="button"
            key={t.id}
            className={`doc-filter-pill ${activeTab === t.id ? "active" : ""}`}
            onClick={() => {
              setActiveTab(t.id);
              setPage(1);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <select
          className="emg3-select"
          aria-label="Filter history by patient"
          value={selectedPatient}
          onChange={(e) => {
            setSelectedPatient(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All patients</option>
          {patients.map((p) => (
            <option key={p.id} value={p.name}>{p.name}</option>
          ))}
        </select>
        <input
          className="emg3-input emg3-search"
          type="search"
          aria-label="Search history"
          placeholder="🔍 Search by patient, doctor, or medicine..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="emg3-select"
          aria-label="Sort history"
          value={sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value);
            setPage(1);
          }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {loading ? (
        <p className="doc-loading" role="status">⏳ Loading clinical history...</p>
      ) : error ? (
        <div className="empty-state" style={{ padding: 28 }}>
          <p className="appt-error" role="alert">{error}</p>
          <button type="button" onClick={refetch} className="hist-refresh-btn" style={{ marginTop: 12 }}>
            Retry
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="hist-empty-box">
          <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>
            {historyItems.length === 0 ? "No history records yet." : "No records match your filters."}
          </p>
        </div>
      ) : (
        <>
          <div className="hist-list">
            {paginatedItems.map((item, index) => {
              const itemKey = `${item.source}-${item.id ?? index}`;
              const isDeleting = deletingKey === itemKey;
              return (
                <div key={itemKey} className={`hist-item hist-item-${item.type}`}>
                  <div>
                    <p className="hist-item-title">{item.title}</p>
                    <p className="hist-item-subtitle">{item.subtitle}</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span className="hist-item-time">
                      {item.time
                        ? new Date(item.time).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Recent"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item)}
                      disabled={isDeleting}
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: isDeleting ? "wait" : "pointer",
                        fontSize: 16,
                      }}
                      title="Delete record"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {visibleItems.length > HISTORY_PAGE_SIZE && (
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
    </div>
  );
}
