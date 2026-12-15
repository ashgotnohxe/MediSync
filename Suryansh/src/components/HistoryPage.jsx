import { useState, useMemo } from "react";
import { useFetch } from "../hooks/useFetch";
import { getHistory, deleteHistory } from "../services/historyService";
import { getAppointments, deleteAppointment } from "../services/appointmentService";
import { getOrders, deleteOrder } from "../services/medicineService";

const tabs = [
  { id: "all", label: "All" },
  { id: "consult", label: "Consultations" },
  { id: "appointment", label: "Appointments" },
  { id: "medicine", label: "Medicines" },
  { id: "sos", label: "SOS" },
];

export default function HistoryPage({ username, displayName }) {
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [deleteError, setDeleteError] = useState("");
  const [deletingKey, setDeletingKey] = useState(null);

  // Fetch consultations/SOS history, appointments, and medicine orders from JSON Server
  const {
    data,
    loading,
    error,
    refetch,
  } = useFetch(async () => {
    const [history, appts, orders] = await Promise.all([
      getHistory(username),
      getAppointments({ patient: username }),
      getOrders({ username }),
    ]);
    return {
      history: history || [],
      appts: appts || [],
      orders: orders || [],
    };
  }, [username]);

  function handleRefresh() {
    setDeleteError("");
    refetch();
  }

  // Delete record from its matching API endpoint and refresh the list
  async function deleteItem(item) {
    if (item.id == null || deletingKey) return;
    const itemKey = `${item.type}-${item.id}`;
    setDeleteError("");
    setDeletingKey(itemKey);

    try {
      if (item.type === "consult" || item.type === "sos") {
        await deleteHistory(item.id);
      } else if (item.type === "appointment") {
        await deleteAppointment(item.id);
      } else if (item.type === "medicine") {
        await deleteOrder(item.id);
      }
      refetch();
    } catch (err) {
      setDeleteError(err?.message || "Could not delete item. Please try again.");
    } finally {
      setDeletingKey(null);
    }
  }

  const historyItems = useMemo(() => {
    const history = data?.history || [];
    const appts = data?.appts || [];
    const orders = data?.orders || [];

    const historyEntries = history.map((record) => {
      if (record.type === "sos") {
        return {
          id: record.id,
          type: "sos",
          title: record.title || record.reason || "Accident / SOS Report",
          subtitle: record.subtitle || "Emergency alert sent to nearby hospitals",
          time: record.time || 0,
        };
      }

      return {
        id: record.id,
        type: "consult",
        title: `Consultation with ${record.doctor}`,
        subtitle: `Prescription: ${record.medicine || "Consultation complete"} (${record.duration || "5:00"})`,
        time: record.time || 0,
      };
    });

    const apptEntries = appts.map((a) => {
      const doctorName = a.doctor?.startsWith("Dr.") ? a.doctor : `Dr. ${a.doctor}`;
      return {
        id: a.id,
        type: "appointment",
        title: `Appointment with ${doctorName}`,
        subtitle: `Scheduled Slot: ${a.slot || a.time}`,
        time: a.bookedAt || (typeof a.time === "number" ? a.time : 0),
      };
    });

    const orderEntries = orders.map((o) => ({
      id: o.id,
      type: "medicine",
      title: `Medicine Order · ${o.items ? o.items.length : 1} item(s)`,
      subtitle: `Total: ₹${o.total}`,
      time: o.placedAt || 0,
    }));

    return [...historyEntries, ...apptEntries, ...orderEntries];
  }, [data]);

  // Tab filter -> Search -> Sort
  const visibleItems = useMemo(
    () =>
      historyItems
        .filter((item) => activeTab === "all" || item.type === activeTab)
        .filter((item) => {
          const q = search.trim().toLowerCase();
          return q === "" || item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q);
        })
        .sort((a, b) => (sortOrder === "newest" ? b.time - a.time : a.time - b.time)),
    [historyItems, activeTab, search, sortOrder]
  );

  return (
    <div className="hist-page">
      <div className="hist-banner">
        <p className="hist-banner-sub">Welcome back,</p>
        <p className="hist-banner-name">{displayName || username || "Patient"}</p>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h3 className="hist-section-title" style={{ margin: 0 }}>Medical History</h3>
        <button onClick={handleRefresh} className="hist-refresh-btn" disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="doc-filters" style={{ marginBottom: "12px" }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`doc-filter-pill ${activeTab === t.id ? "active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search + Sort */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap" }}>
        <input
          className="auth-input"
          style={{ flex: 1, minWidth: "200px", marginBottom: 0 }}
          placeholder="🔍 Search history..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="auth-input"
          style={{ width: "180px", marginBottom: 0 }}
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {deleteError && <p className="appt-error">{deleteError}</p>}

      {/* Loading / Error / Empty / List */}
      {loading ? (
        <p style={{ padding: "30px", textAlign: "center" }}>⏳ Loading history...</p>
      ) : error ? (
        <div style={{ padding: "30px", textAlign: "center" }}>
          <p className="appt-error">{error}</p>
          <button onClick={handleRefresh} className="hist-refresh-btn">
            Retry
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="hist-empty-box">
          <p style={{ fontSize: "16px", fontWeight: 600, color: "#1e293b", marginBottom: "6px" }}>
            {historyItems.length === 0 ? "No history yet!" : "Nothing matches your search"}
          </p>
          <p style={{ fontSize: "14px", color: "#64748b" }}>
            Your doctor consultations, appointment bookings, medicine orders, and SOS reports will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="hist-list">
          {visibleItems.map((item, index) => {
            const itemKey = `${item.type}-${item.id ?? index}`;
            const isDeleting = deletingKey === itemKey;

            return (
              <div key={itemKey} className={`hist-item hist-item-${item.type}`}>
                <div>
                  <p className="hist-item-title">{item.title}</p>
                  <p className="hist-item-subtitle">{item.subtitle}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span className="hist-item-time">
                    {new Date(item.time).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  <button
                    onClick={() => deleteItem(item)}
                    disabled={isDeleting}
                    style={{ border: "none", background: "transparent", cursor: isDeleting ? "wait" : "pointer", fontSize: "16px" }}
                    title="Delete"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
