import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { getBeds, updateBed } from "../services/hospitalService";

function BedList({ initialBeds }) {
  const [beds, setBeds] = useState(initialBeds);
  const [savingId, setSavingId] = useState(null);
  const [saveError, setSaveError] = useState("");

  async function changeBedCount(hospital, available) {
    if (savingId !== null) return;

    const changes = { available, beds: available };
    setSavingId(hospital.id);
    setSaveError("");

    // Show the new count while the server saves it.
    setBeds(beds.map((bed) => bed.id === hospital.id ? { ...bed, ...changes } : bed));

    try {
      await updateBed(hospital.id, changes);
    } catch {
      setBeds(beds);
      setSaveError(`Could not update beds for ${hospital.name}. Try again.`);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="card-list">
      {saveError && <p role="alert" className="appt-error">{saveError}</p>}
      {beds.map((hospital) => {
        const available = Number(hospital.available ?? hospital.beds ?? 0);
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
  );
}

function BedsPage() {
  const { data, loading, error, refetch } = useFetch(getBeds);

  return (
    <div className="page-container">
      <h2>Bed Availability Management</h2>
      <p className="subtitle">Update emergency bed counts across connected hospitals.</p>

      {loading && <p role="status">Loading hospital beds...</p>}
      {error && (
        <div className="empty-state">
          <p role="alert">Could not load hospital beds. {error}</p>
          <button type="button" className="hist-refresh-btn" onClick={refetch}>Retry</button>
        </div>
      )}
      {data?.length === 0 && <p className="empty-state">No hospitals found.</p>}
      {data?.length > 0 && <BedList initialBeds={data} />}
    </div>
  );
}

export default function DoctorBedsPage() {
  if (localStorage.getItem("cb_role") !== "doctor") {
    return <Navigate to="/history" replace />;
  }
  return <BedsPage />;
}
