import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { getHistory, deleteHistory } from "../services/historyService";
import { getAppointments, deleteAppointment } from "../services/appointmentService";
import { getOrders } from "../services/medicineService";
import { getEmergencies, deleteEmergency } from "../services/hospitalService";
import Modal from "./common/Modal";
import Button from "./common/Button";

const TABS = [
  { id: "all", label: "All Activities" },
  { id: "appointment", label: "Appointments" },
  { id: "consult", label: "Consultations" },
  { id: "sos", label: "Emergency" },
  { id: "medicine", label: "Medicines" },
];

function formatDateTime(timestamp) {
  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage({ username, displayName }) {
  const { user } = useAuth();
  const activeUsername = username || user?.username || "";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");

  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchAllActivities() {
      setLoading(true);
      setError("");

      try {
        const [apptRes, histRes, emgRes, orderRes] = await Promise.allSettled([
          getAppointments(activeUsername ? { patient: activeUsername } : {}),
          getHistory(activeUsername || undefined),
          getEmergencies(activeUsername ? { username: activeUsername } : {}),
          getOrders(activeUsername ? { username: activeUsername } : {}),
        ]);

        if (cancelled) return;

        const allFailed =
          apptRes.status === "rejected" &&
          histRes.status === "rejected" &&
          emgRes.status === "rejected" &&
          orderRes.status === "rejected";

        if (allFailed) {
          throw new Error(
            apptRes.reason?.message ||
              histRes.reason?.message ||
              "Could not load your history. Please try again."
          );
        }

        const appts = apptRes.status === "fulfilled" ? apptRes.value : [];
        const historyRows = histRes.status === "fulfilled" ? histRes.value : [];
        const emergencies = emgRes.status === "fulfilled" ? emgRes.value : [];
        const orders = orderRes.status === "fulfilled" ? orderRes.value : [];

        // A. Appointments
        const apptItems = (Array.isArray(appts) ? appts : []).map((a) => ({
          key: `appt-${a.id}`,
          rawId: a.id,
          source: "appointment",
          type: "appointment",
          title: `Appointment with ${a.doctor || "Doctor"}`,
          details: `Slot: ${a.slot || a.time || "Scheduled"}`,
          status: a.status || "waiting",
          time: a.bookedAt || Date.now(),
          deletable: a.id !== undefined,
        }));

        // B. Doctor Consultations (+ any legacy SOS entries stored in /history)
        const consultItems = (Array.isArray(historyRows) ? historyRows : []).map((h) => {
          const isSos = h.type === "sos";
          return {
            key: `hist-${h.id}`,
            rawId: h.id,
            source: "history",
            type: isSos ? "sos" : "consult",
            title: isSos
              ? h.title || "Emergency / SOS Alert"
              : `Consultation with ${h.doctor || "Doctor"}`,
            details: isSos
              ? h.subtitle || "Emergency alert sent to hospital"
              : `Prescription: ${h.medicine || "Completed"} · Duration: ${h.duration || "05:00"}`,
            status: h.status || (isSos ? "Dispatched" : "Completed"),
            time: h.time || Date.now(),
            deletable: h.id !== undefined,
          };
        });

        // C. Emergency / SOS requests
        const sosItems = (Array.isArray(emergencies) ? emergencies : []).map((e) => ({
          key: `emg-${e.id}`,
          rawId: e.id,
          source: "emergency",
          type: "sos",
          title: `Emergency: ${e.emergencyType || "SOS Request"}`,
          details: `${e.details || "Emergency alert dispatched"}${e.hospital ? ` · ${e.hospital}` : ""}`,
          status: e.status || "Dispatched",
          time: e.time || Date.now(),
          deletable: e.id !== undefined,
        }));

        // D. Medicine Orders
        const orderItems = (Array.isArray(orders) ? orders : []).map((o) => {
          const medSummary = Array.isArray(o.items)
            ? o.items.map((item) => `${item.name} (x${item.qty})`).join(", ")
            : "Medicine Order";
          const totalQty = Array.isArray(o.items)
            ? o.items.reduce((sum, item) => sum + (item.qty || 1), 0)
            : 1;

          return {
            key: `order-${o.id}`,
            rawId: o.id,
            source: "order",
            type: "medicine",
            title: `Medicine Order · ${medSummary}`,
            details: `Quantity: ${totalQty} · Total: ₹${o.total ?? 0}`,
            status: o.status || "Confirmed",
            time: o.placedAt || Date.now(),
            deletable: false,
          };
        });

        setItems([...apptItems, ...consultItems, ...sosItems, ...orderItems]);
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Could not load your history. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchAllActivities();
    return () => {
      cancelled = true;
    };
  }, [activeUsername, reloadCount]);

  function handleRefresh() {
    setReloadCount((c) => c + 1);
  }

  async function handleConfirmDelete() {
    if (!itemToDelete) return;
    setDeleting(true);
    try {
      if (itemToDelete.source === "history") {
        await deleteHistory(itemToDelete.rawId);
      } else if (itemToDelete.source === "appointment") {
        await deleteAppointment(itemToDelete.rawId);
      } else if (itemToDelete.source === "emergency") {
        await deleteEmergency(itemToDelete.rawId);
      }
      setItems((prev) => prev.filter((item) => item.key !== itemToDelete.key));
      setItemToDelete(null);
      setToast("Record deleted successfully.");
      setTimeout(() => setToast(""), 2500);
    } catch (err) {
      setError(err?.message || "Failed to delete record.");
      setItemToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  // Unique statuses for the filter dropdown
  const availableStatuses = useMemo(
    () => Array.from(new Set(items.map((item) => item.status))),
    [items]
  );

  // Filter by tab -> status -> search -> sort
  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items
      .filter((item) => activeTab === "all" || item.type === activeTab)
      .filter((item) => statusFilter === "all" || item.status === statusFilter)
      .filter(
        (item) =>
          query === "" ||
          item.title.toLowerCase().includes(query) ||
          item.details.toLowerCase().includes(query) ||
          item.status.toLowerCase().includes(query)
      )
      .sort((a, b) => (sortOrder === "newest" ? b.time - a.time : a.time - b.time));
  }, [items, activeTab, statusFilter, search, sortOrder]);

  return (
    <section className="hist-page" aria-label="Patient Medical History">
      <div className="hist-banner">
        <p className="hist-banner-sub">Welcome back,</p>
        <p className="hist-banner-name">{displayName || activeUsername || "Patient"}</p>
      </div>

      <div className="hist-header-row">
        <h2 className="hist-section-title" style={{ margin: 0 }}>
          Medical History
        </h2>
        <button type="button" onClick={handleRefresh} className="hist-refresh-btn" disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {/* Category Tabs */}
      <div className="doc-filters" style={{ marginBottom: "12px" }} role="tablist" aria-label="History Categories">
        {TABS.map((t) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            key={t.id}
            className={`doc-filter-pill ${activeTab === t.id ? "active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search + Status Filter + Sort */}
      <div className="hist-controls-row">
        <input
          type="search"
          aria-label="Search medical history"
          className="auth-input"
          style={{ flex: 1, minWidth: "200px", marginBottom: 0 }}
          placeholder="🔍 Search by doctor, medicine, emergency..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter by status"
          className="auth-input"
          style={{ width: "160px", marginBottom: 0 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {availableStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort medical history"
          className="auth-input"
          style={{ width: "160px", marginBottom: 0 }}
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {/* Loading / Error / Empty / List */}
      {loading ? (
        <div className="hist-skeleton-list" role="status" aria-label="Loading history">
          <p style={{ padding: "24px", textAlign: "center" }}>⏳ Loading history...</p>
        </div>
      ) : error ? (
        <div className="hist-empty-box" role="alert">
          <p className="appt-error">{error}</p>
          <button type="button" onClick={handleRefresh} className="hist-refresh-btn" style={{ marginTop: "10px" }}>
            Retry
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="hist-empty-box">
          <p className="hist-empty-title">
            {items.length === 0 ? "No history yet!" : "Nothing matches your filter"}
          </p>
          <p className="hist-empty-desc">
            Your appointments, doctor consultations, emergency requests, and medicine orders will appear here.
          </p>
        </div>
      ) : (
        <div className="hist-list">
          {visibleItems.map((item) => (
            <article key={item.key} className={`hist-item hist-item-${item.type}`}>
              <div>
                <p className="hist-item-title">{item.title}</p>
                <p className="hist-item-subtitle">{item.details}</p>
                <p className="hist-item-subtitle">
                  Status: <strong>{item.status}</strong>
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <span className="hist-item-time">{formatDateTime(item.time)}</span>
                {item.deletable && (
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="hist-delete-btn"
                    aria-label={`Delete ${item.title}`}
                    title="Delete record"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(itemToDelete)}
        onClose={() => !deleting && setItemToDelete(null)}
        title="Delete Medical Record"
      >
        <p style={{ marginBottom: "16px", color: "var(--theme-text-secondary)" }}>
          Are you sure you want to delete <strong>{itemToDelete?.title}</strong>?
        </p>
        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
          <Button variant="danger" onClick={handleConfirmDelete} disabled={deleting}>
            {deleting ? "Deleting..." : "Confirm Delete"}
          </Button>
        </div>
      </Modal>

      {toast && (
        <div className="emg3-toast" role="status">
          {toast}
        </div>
      )}
    </section>
  );
}
