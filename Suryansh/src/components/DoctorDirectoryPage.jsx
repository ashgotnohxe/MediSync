import { useState, useMemo, useCallback, memo, lazy, Suspense } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDebounce } from "../hooks/useDebounce";
import { useFetch } from "../hooks/useFetch";
import { getDoctors } from "../services/doctorService";
import {
  DOCTOR_SPECIALTIES,
  DOCTOR_PAGE_SIZE,
  buildDoctorQueryParams,
} from "../utils/doctorPortalHelpers";

const DoctorProfileModal = lazy(() => import("./DoctorProfileModal"));

const DoctorDirectoryCard = memo(function DoctorDirectoryCard({
  doctor,
  onViewProfile,
  onBook,
}) {
  return (
    <div className="doc-card">
      <div className="doc-card-top">
        <div className="doc-avatar" aria-hidden="true">🧑‍⚕️</div>
        <div>
          <h3 className="doc-name">{doctor.name}</h3>
          <p className="doc-spec">{doctor.specialty}</p>
          <p className="doc-exp">{doctor.experience} exp · ⭐ {doctor.rating}</p>
        </div>
      </div>
      <div className="doc-card-bottom">
        <span className="doc-price">
          {doctor.price != null ? `₹${doctor.price} / consult` : "OPD Consult"}
        </span>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="modal-cancel-btn"
            style={{ width: "auto", padding: "6px 12px", fontSize: "12.5px" }}
            onClick={() => onViewProfile(doctor)}
          >
            Profile
          </button>
          <Link
            to={`/doctors/${doctor.id}`}
            className="modal-cancel-btn"
            style={{
              width: "auto",
              padding: "6px 12px",
              fontSize: "12.5px",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            Details
          </Link>
          <button
            type="button"
            className="doc-call-btn"
            onClick={() => onBook(doctor)}
          >
            Book Appt
          </button>
        </div>
      </div>
    </div>
  );
});

export default function DoctorDirectoryPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(1);
  const [profileDoctor, setProfileDoctor] = useState(null);

  const debouncedSearch = useDebounce(search, 300);

  const queryParams = useMemo(
    () =>
      buildDoctorQueryParams({
        page,
        filter,
        search: debouncedSearch,
        sortBy,
        limit: DOCTOR_PAGE_SIZE,
      }),
    [page, filter, debouncedSearch, sortBy]
  );

  const { data, loading, error, refetch } = useFetch(
    () => getDoctors(queryParams),
    [queryParams]
  );

  const doctors = useMemo(() => data || [], [data]);

  const handleSearchChange = useCallback((event) => {
    setSearch(event.target.value);
    setPage(1);
  }, []);

  const handleSortChange = useCallback((event) => {
    setSortBy(event.target.value);
    setPage(1);
  }, []);

  const handleFilterChange = useCallback((specialty) => {
    setFilter(specialty);
    setPage(1);
  }, []);

  const handleViewProfile = useCallback((doctor) => {
    setProfileDoctor(doctor);
  }, []);

  const handleCloseProfile = useCallback(() => {
    setProfileDoctor(null);
  }, []);

  const handleBookForDoctor = useCallback(
    (doctor) => {
      setProfileDoctor(null);
      navigate("/doctor-portal/appointments", {
        state: { selectedDoctor: doctor.name },
      });
    },
    [navigate]
  );

  return (
    <div className="doc-page">
      <div className="doc-header">
        <h2 className="doc-title">Doctor Directory</h2>
        <p className="doc-subtitle">
          Browse specialists, compare fees &amp; ratings, and schedule patient appointments
        </p>
      </div>

      {/* Debounced Search + Sort */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap" }}>
        <input
          className="auth-input"
          style={{ flex: 1, minWidth: "200px", marginBottom: 0 }}
          type="search"
          aria-label="Search doctor by name or specialty"
          placeholder="🔍 Search doctor or specialty..."
          value={search}
          onChange={handleSearchChange}
        />
        <select
          className="auth-input"
          style={{ width: "210px", marginBottom: 0 }}
          aria-label="Sort doctors"
          value={sortBy}
          onChange={handleSortChange}
        >
          <option value="default">Sort: Default</option>
          <option value="priceLow">Price: Low to High</option>
          <option value="priceHigh">Price: High to Low</option>
          <option value="rating">Rating: Best First</option>
        </select>
      </div>

      {/* Specialty filter pills */}
      <div className="doc-filters">
        {DOCTOR_SPECIALTIES.map((specialty) => (
          <button
            type="button"
            key={specialty}
            className={`doc-filter-pill ${filter === specialty ? "active" : ""}`}
            onClick={() => handleFilterChange(specialty)}
          >
            {specialty}
          </button>
        ))}
      </div>

      {/* Loading skeleton UI */}
      {loading && (
        <div>
          <p className="doc-loading" role="status" style={{ padding: "12px 0 20px" }}>
            ⏳ Loading doctors...
          </p>
          <div className="doc-grid">
            {Array.from({ length: DOCTOR_PAGE_SIZE }).map((_, idx) => (
              <div key={idx} className="doc-card" style={{ opacity: 0.6 }}>
                <div className="doc-card-top">
                  <div className="doc-avatar">⏳</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ height: "16px", width: "70%", background: "#e2e8f0", borderRadius: "6px", marginBottom: "8px" }} />
                    <div style={{ height: "12px", width: "50%", background: "#e2e8f0", borderRadius: "6px", marginBottom: "6px" }} />
                    <div style={{ height: "12px", width: "40%", background: "#e2e8f0", borderRadius: "6px" }} />
                  </div>
                </div>
                <div className="doc-card-bottom">
                  <div style={{ height: "16px", width: "80px", background: "#e2e8f0", borderRadius: "6px" }} />
                  <div style={{ height: "32px", width: "110px", background: "#e2e8f0", borderRadius: "10px" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error state with Retry */}
      {!loading && error && (
        <div className="empty-state" style={{ padding: "30px", textAlign: "center" }}>
          <p className="appt-error" role="alert">Could not load doctors. {error}</p>
          <button type="button" className="doc-call-btn" style={{ marginTop: "12px" }} onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && doctors.length === 0 && (
        <div className="empty-state">
          <p>No doctors found. Try a different search or filter.</p>
        </div>
      )}

      {/* Doctors Grid */}
      {!loading && !error && doctors.length > 0 && (
        <div className="doc-grid">
          {doctors.map((doctor) => (
            <DoctorDirectoryCard
              key={doctor.id}
              doctor={doctor}
              onViewProfile={handleViewProfile}
              onBook={handleBookForDoctor}
            />
          ))}
        </div>
      )}

      {/* Prev / Next Pagination */}
      {!loading && !error && (doctors.length > 0 || page > 1) && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "12px", margin: "24px 0" }}>
          <button
            type="button"
            className="doc-filter-pill"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{ opacity: page === 1 ? 0.5 : 1, cursor: page === 1 ? "not-allowed" : "pointer" }}
          >
            ← Prev
          </button>
          <span style={{ fontWeight: 600, fontSize: "14px" }}>Page {page}</span>
          <button
            type="button"
            className="doc-filter-pill"
            disabled={doctors.length < DOCTOR_PAGE_SIZE}
            onClick={() => setPage((p) => p + 1)}
            style={{
              opacity: doctors.length < DOCTOR_PAGE_SIZE ? 0.5 : 1,
              cursor: doctors.length < DOCTOR_PAGE_SIZE ? "not-allowed" : "pointer",
            }}
          >
            Next →
          </button>
        </div>
      )}

      {profileDoctor && (
        <Suspense fallback={null}>
          <DoctorProfileModal
            doctor={profileDoctor}
            onClose={handleCloseProfile}
            onConsult={handleBookForDoctor}
          />
        </Suspense>
      )}
    </div>
  );
}
