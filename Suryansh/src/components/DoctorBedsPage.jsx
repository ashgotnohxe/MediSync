import { useContext, useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import { AuthContext } from "../context/AuthContext";
import { getBeds, getHospitals, getEmergencies, updateBed } from "../services/hospitalService";
import { getHistory } from "../services/historyService";
import { readStoredUserRole } from "../utils/doctorPortalHelpers";

function getAvailable(hospital) {
  return Number(hospital.available ?? hospital.beds ?? 0);
}

function BedList({ initialBeds }) {
  const [beds, setBeds] = useState(initialBeds);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("none");
  const [savingId, setSavingId] = useState(null);
  const [saveError, setSaveError] = useState("");

  const debouncedSearch = useDebounce(search, 250);

  const visibleBeds = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const filtered = beds.filter(
      (h) =>
        (h.name || "").toLowerCase().includes(q) ||
        (h.type || "").toLowerCase().includes(q)
    );
    if (sort === "high") {
      return [...filtered].sort((a, b) => getAvailable(b) - getAvailable(a));
    }
    if (sort === "low") {
      return [...filtered].sort((a, b) => getAvailable(a) - getAvailable(b));
    }
    return filtered;
  }, [beds, debouncedSearch, sort]);

  async function changeBedCount(hospital, available) {
    if (savingId !== null) return;

    const previousBeds = beds;
    const changes = { available, beds: available };
    setSavingId(hospital.id);
    setSaveError("");

    setBeds((curr) => curr.map((bed) => (bed.id === hospital.id ? { ...bed, ...changes } : bed)));

    try {
      await updateBed(hospital.id, changes);
    } catch {
      setBeds(previousBeds);
      setSaveError(`Could not update beds for ${hospital.name}. Try again.`);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <div className="emg3-controls">
        <input
          className="emg3-input emg3-search"
          type="search"
          aria-label="Search hospital beds"
          placeholder="🔍 Search hospital or ward..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="emg3-select"
          aria-label="Sort hospital beds"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="none">Sort: Default</option>
          <option value="high">Most beds first</option>
          <option value="low">Least beds first</option>
        </select>
      </div>

      {saveError && <p role="alert" className="appt-error">{saveError}</p>}

      {visibleBeds.length === 0 ? (
        <p className="empty-state">No hospitals match your search.</p>
      ) : (
        <div className="card-list">
          {visibleBeds.map((hospital) => {
            const available = getAvailable(hospital);
            const total = Number(hospital.total ?? hospital.totalBeds ?? 0);
            const isAvailable = available > 0;
            const percentage = total > 0 ? (available / total) * 100 : 0;
            const saving = savingId !== null;

            return (
              <div key={hospital.id} className="card bed-card">
                <div className="card-header">
                  <div>
                    <h3>{hospital.name}</h3>
                    <div className="tags">
                      {hospital.type && <span className="badge red-badge">{hospital.type}</span>}
                      {hospital.categories?.map((category) => (
                        <span key={category} className="badge blue-badge">{category}</span>
                      ))}
                    </div>
                  </div>
                  <div className={`status ${isAvailable ? "status-green" : "status-red"}`}>
                    {available} / {total} free
                  </div>
                </div>

                <div className="progress-container">
                  <div
                    className={`progress-bar ${isAvailable ? "bg-green" : "bg-red"}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="bed-controls">
                  <button
                    type="button"
                    className="control-btn"
                    onClick={() => changeBedCount(hospital, available - 1)}
                    disabled={saving || available <= 0}
                    aria-label={`Decrease bed count for ${hospital.name}`}
                  >
                    −
                  </button>
                  <div className="control-value">
                    <span className="big-number">{available}</span>
                    <span className="small-text">{savingId === hospital.id ? "Saving..." : "Available"}</span>
                  </div>
                  <button
                    type="button"
                    className="control-btn"
                    onClick={() => changeBedCount(hospital, available + 1)}
                    disabled={saving || available >= total}
                    aria-label={`Increase bed count for ${hospital.name}`}
                  >
                    +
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

function BedsPage() {
  const { data, loading, error, refetch } = useFetch(async () => {
    const [beds, hospitals, history, emergencies] = await Promise.all([
      getBeds(),
      getHospitals().catch(() => []),
      getHistory().catch(() => []),
      getEmergencies().catch(() => []),
    ]);

    const historySos = (history || [])
      .filter((item) => item.type === "sos")
      .map((item) => ({
        id: `hist-${item.id}`,
        username: item.username || "Patient",
        title: item.title || "Emergency SOS",
        subtitle: item.subtitle || "Emergency dispatch alert",
        date: item.date || (item.time ? new Date(item.time).toLocaleDateString() : "Recent"),
      }));

    const emergencyList = (emergencies || []).map((item) => ({
      id: `emg-${item.id}`,
      username: item.username || "Patient",
      title: item.emergencyType || "Emergency SOS",
      subtitle: `${item.hospital || "Hospital"} · ${item.details || item.status || "Dispatched"}`,
      date: item.time ? new Date(item.time).toLocaleDateString() : "Recent",
    }));

    return {
      beds: beds || [],
      hospitals: hospitals || [],
      sosAlerts: [...emergencyList, ...historySos],
    };
  }, []);

  const beds = data?.beds || [];
  const hospitals = data?.hospitals || [];
  const sosAlerts = data?.sosAlerts || [];

  const totalBeds = beds.reduce((sum, b) => sum + Number(b.total ?? b.totalBeds ?? 0), 0);
  const freeBeds = beds.reduce((sum, b) => sum + getAvailable(b), 0);

  return (
    <div className="page-container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 style={{ marginTop: 0 }}>Emergency, Hospitals &amp; Bed Management</h2>
          <p className="subtitle" style={{ marginBottom: 16 }}>
            Monitor live hospital bed capacity ({freeBeds} / {totalBeds} free across {hospitals.length || beds.length} hospitals) and SOS alerts.
          </p>
        </div>
        <button type="button" className="hist-refresh-btn" onClick={refetch} disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {loading && <p role="status" className="doc-loading">Loading hospital beds...</p>}
      {error && (
        <div className="empty-state">
          <p role="alert">Could not load hospital beds. {error}</p>
          <button type="button" className="hist-refresh-btn" onClick={refetch}>Retry</button>
        </div>
      )}

      {!loading && !error && beds.length === 0 && <p className="empty-state">No hospitals found.</p>}
      {!loading && !error && beds.length > 0 && <BedList key={beds.length} initialBeds={beds} />}

      {!loading && !error && (
        <div style={{ marginTop: 28 }}>
          <h3 className="doc-section-heading">🆘 Recent Patient SOS Alerts ({sosAlerts.length})</h3>
          {sosAlerts.length === 0 ? (
            <div className="doc-empty-queue">No active SOS emergency alerts logged.</div>
          ) : (
            <div className="hist-list">
              {sosAlerts.map((alert) => (
                <div key={alert.id} className="hist-item hist-item-sos">
                  <div>
                    <p className="hist-item-title">
                      {alert.username} · {alert.title}
                    </p>
                    <p className="hist-item-subtitle">{alert.subtitle}</p>
                  </div>
                  <span className="hist-item-time">{alert.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DoctorBedsPage() {
  const auth = useContext(AuthContext);
  const role = auth?.user?.role || readStoredUserRole();
  if (role !== "doctor") {
    return <Navigate to="/history" replace />;
  }
  return <BedsPage />;
}
