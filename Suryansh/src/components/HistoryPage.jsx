import { useState, useMemo } from "react";

const tabs = [
  { id: "all", label: "All" },
  { id: "consult", label: "Consultations" },
  { id: "appointment", label: "Appointments" },
  { id: "medicine", label: "Medicines" },
  { id: "sos", label: "SOS" },
];

function readJson(key) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

function readAllHistory(username) {
  return {
    appts: readJson(`appts_${username}`),
    orders: readJson(`medorders_${username}`),
    sos: readJson(`sos_${username}`),
    consults: localStorage.getItem(`consults_${username}`)
      ? readJson(`consults_${username}`)
      : readJson(`hist_${username}`),
  };
}

export default function HistoryPage({ username, displayName }) {
  const [initial] = useState(() => {
    try {
      return { data: readAllHistory(username), err: "" };
    } catch {
      return {
        data: { appts: [], orders: [], sos: [], consults: [] },
        err: "Could not load your history. Please try again.",
      };
    }
  });

  const [appts, setAppts] = useState(initial.data.appts);
  const [orders, setOrders] = useState(initial.data.orders);
  const [sos, setSos] = useState(initial.data.sos);
  const [consults, setConsults] = useState(initial.data.consults);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initial.err);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  function loadAll() {
    setLoading(true);
    setError("");
    setTimeout(() => {
      try {
        const next = readAllHistory(username);
        setAppts(next.appts);
        setOrders(next.orders);
        setSos(next.sos);
        setConsults(next.consults);
      } catch {
        setError("Could not load your history. Please try again.");
      }
      setLoading(false);
    }, 300);
  }

  // Delete (CRUD)
  function deleteItem(item) {
    const sources = {
      consult: { key: "consults_", list: consults, set: setConsults },
      appointment: { key: "appts_", list: appts, set: setAppts },
      medicine: { key: "medorders_", list: orders, set: setOrders },
      sos: { key: "sos_", list: sos, set: setSos },
    };
    const src = sources[item.type];
    const updated = src.list.filter((_, i) => i !== item.index);
    localStorage.setItem(src.key + username, JSON.stringify(updated));
    src.set(updated);
  }

  const historyItems = useMemo(
    () => [
      ...consults.map((c, i) => ({
        type: "consult",
        index: i,
        title: `Consultation with ${c.doctor}`,
        subtitle: `Prescription: ${c.medicine || "Consultation complete"} (${c.duration || "5:00"})`,
        time: c.time || 0,
      })),
      ...appts.map((a, i) => ({
        type: "appointment",
        index: i,
        title: `Appointment with Dr. ${a.doctor}`,
        subtitle: `Scheduled Slot: ${a.slot || a.time}`,
        time: a.bookedAt || a.time || 0,
      })),
      ...orders.map((o, i) => ({
        type: "medicine",
        index: i,
        title: `Medicine Order · ${o.items ? o.items.length : 1} item(s)`,
        subtitle: `Total: ₹${o.total}`,
        time: o.placedAt || 0,
      })),
      ...sos.map((s, i) => ({
        type: "sos",
        index: i,
        title: s.type || "Accident / SOS Report",
        subtitle: "Emergency alert sent to nearby hospitals",
        time: s.time || 0,
      })),
    ],
    [consults, appts, orders, sos]
  );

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
        <button onClick={loadAll} className="hist-refresh-btn">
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

      {/* Loading / Error / Empty / List */}
      {loading ? (
        <p style={{ padding: "30px", textAlign: "center" }}>⏳ Loading history...</p>
      ) : error ? (
        <div style={{ padding: "30px", textAlign: "center" }}>
          <p className="appt-error">{error}</p>
          <button onClick={loadAll} className="hist-refresh-btn">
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
          {visibleItems.map((item) => (
            <div key={item.type + item.index} className={`hist-item hist-item-${item.type}`}>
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
                  style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: "16px" }}
                  title="Delete"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
