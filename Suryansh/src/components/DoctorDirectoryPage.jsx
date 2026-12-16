import { useState } from "react";
import { useDebounce } from "../hooks/useDebounce";
import { useFetch } from "../hooks/useFetch";
import { getDoctors } from "../services/doctorService";

export default function DoctorDirectoryPage() {
  const { data, loading, error, refetch } = useFetch(getDoctors);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm.trim().toLowerCase());

  const doctors = data || [];
  const filteredDoctors = doctors.filter((doctor) => {
    const nameMatches = (doctor.name || "").toLowerCase().includes(debouncedSearch);
    const specialtyMatches = (doctor.specialty || "").toLowerCase().includes(debouncedSearch);
    return nameMatches || specialtyMatches;
  });

  return (
    <div className="page-container">
      <h2>Doctor Directory</h2>
      <p className="subtitle">Browse all healthcare professionals in the MediSync network.</p>

      <div className="search-container">
        <input
          className="search-input"
          type="search"
          aria-label="Search by name or specialty"
          placeholder="Search by name or specialty..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      {loading && <p role="status">Loading doctors...</p>}
      {error && (
        <div className="empty-state">
          <p role="alert">Could not load doctors. {error}</p>
          <button type="button" className="hist-refresh-btn" onClick={refetch}>Retry</button>
        </div>
      )}

      {!loading && !error && filteredDoctors.length === 0 && (
        <div className="empty-state">
          <p>{doctors.length ? "No doctors match your search." : "No doctors found."}</p>
        </div>
      )}

      <div className="card-list">
        {filteredDoctors.map((doctor) => (
          <div key={doctor.id} className="card doctor-card">
            <div className="avatar-circle" aria-hidden="true">
              <span className="avatar-icon">🧑‍⚕️</span>
            </div>
            <div className="card-info">
              <h3>{doctor.name}</h3>
              <p className="specialty-text">{doctor.specialty} • {doctor.experience} experience</p>
              <div className="rating">⭐ {doctor.rating} Rating</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
