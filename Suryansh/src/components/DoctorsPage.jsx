import { useState, useMemo, useCallback, lazy, Suspense } from "react";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import { getDoctors } from "../services/doctorService";
import DoctorCard from "./DoctorCard";

const DoctorConsultModal = lazy(() => import("./DoctorConsultModal"));
const DoctorProfileModal = lazy(() => import("./DoctorProfileModal"));

const SPECIALTIES = [
  "All",
  "General Physician",
  "Cardiologist",
  "Pediatrician",
  "Dermatologist",
  "Orthopedic",
  "Gynecologist",
  "ENT Specialist",
  "Neurologist",
];

const PAGE_SIZE = 6;

export default function DoctorsPage({ username }) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(1);
  const [consultDoctor, setConsultDoctor] = useState(null);
  const [profileDoctor, setProfileDoctor] = useState(null);

  const debouncedSearch = useDebounce(search, 300);

  // Build memoized query params so API requests only change when filters/page update
  const queryParams = useMemo(() => {
    const params = { _page: page, _limit: PAGE_SIZE };
    if (filter !== "All") params.specialty = filter;
    if (debouncedSearch.trim()) params.q = debouncedSearch.trim();

    if (sortBy === "priceLow") {
      params._sort = "price";
      params._order = "asc";
    } else if (sortBy === "priceHigh") {
      params._sort = "price";
      params._order = "desc";
    } else if (sortBy === "rating") {
      params._sort = "rating";
      params._order = "desc";
    }

    return params;
  }, [page, filter, debouncedSearch, sortBy]);

  // Fetch doctors from the REST API with filter, search, sort, and pagination
  const { data, loading, error: loadError, refetch } = useFetch(
    () => getDoctors(queryParams),
    [queryParams]
  );

  const doctors = useMemo(() => data || [], [data]);

  const handleSearchChange = useCallback((e) => {
    setSearch(e.target.value);
    setPage(1);
  }, []);

  const handleSortChange = useCallback((e) => {
    setSortBy(e.target.value);
    setPage(1);
  }, []);

  const handleFilterChange = useCallback((specialty) => {
    setFilter(specialty);
    setPage(1);
  }, []);

  const handlePrevPage = useCallback(() => {
    setPage((p) => Math.max(1, p - 1));
  }, []);

  const handleNextPage = useCallback(() => {
    setPage((p) => p + 1);
  }, []);

  const handleViewProfile = useCallback((doc) => {
    setProfileDoctor(doc);
  }, []);

  const handleConsult = useCallback((doc) => {
    setConsultDoctor(doc);
  }, []);

  const handleCloseConsult = useCallback(() => {
    setConsultDoctor(null);
  }, []);

  const handleCloseProfile = useCallback(() => {
    setProfileDoctor(null);
  }, []);

  const handleProfileConsult = useCallback((doc) => {
    setProfileDoctor(null);
    setConsultDoctor(doc);
  }, []);

  // Active consultation flow replaces the directory view until closed
  if (consultDoctor) {
    return (
      <Suspense fallback={<div className="doc-loading">Loading consultation...</div>}>
        <DoctorConsultModal
          doctor={consultDoctor}
          username={username}
          onClose={handleCloseConsult}
        />
      </Suspense>
    );
  }

  return (
    <div className="doc-page">
      <div className="doc-header">
        <h2 className="doc-title">Find a Doctor & Consult Online</h2>
        <p className="doc-subtitle">Talk to top specialists via real-time encrypted consultation</p>
      </div>

      {/* Search + Sort */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap" }}>
        <input
          className="auth-input"
          style={{ flex: 1, minWidth: "200px", marginBottom: 0 }}
          placeholder="🔍 Search doctor or specialty..."
          value={search}
          onChange={handleSearchChange}
        />
        <select
          className="auth-input"
          style={{ width: "200px", marginBottom: 0 }}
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
        {SPECIALTIES.map((specialty) => (
          <button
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
          <p className="doc-loading" style={{ padding: "12px 0 20px" }}>⏳ Loading doctors...</p>
          <div className="doc-grid">
            {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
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

      {/* Error state with Retry button */}
      {!loading && loadError && (
        <div style={{ padding: "30px", textAlign: "center" }}>
          <p className="appt-error">{loadError}</p>
          <button className="doc-call-btn" style={{ marginTop: "12px" }} onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !loadError && doctors.length === 0 && (
        <p style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
          No doctors found. Try a different search.
        </p>
      )}

      {/* Doctors Grid */}
      {!loading && !loadError && doctors.length > 0 && (
        <div className="doc-grid">
          {doctors.map((doc) => (
            <DoctorCard
              key={doc.id}
              doctor={doc}
              onViewProfile={handleViewProfile}
              onConsult={handleConsult}
            />
          ))}
        </div>
      )}

      {/* Prev / Next pagination */}
      {!loading && !loadError && (doctors.length > 0 || page > 1) && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "12px", margin: "24px 0" }}>
          <button
            className="doc-filter-pill"
            disabled={page === 1}
            onClick={handlePrevPage}
            style={{ opacity: page === 1 ? 0.5 : 1, cursor: page === 1 ? "not-allowed" : "pointer" }}
          >
            ← Prev
          </button>
          <span style={{ fontWeight: 600, fontSize: "14px" }}>Page {page}</span>
          <button
            className="doc-filter-pill"
            disabled={doctors.length < PAGE_SIZE}
            onClick={handleNextPage}
            style={{ opacity: doctors.length < PAGE_SIZE ? 0.5 : 1, cursor: doctors.length < PAGE_SIZE ? "not-allowed" : "pointer" }}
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
            onConsult={handleProfileConsult}
          />
        </Suspense>
      )}
    </div>
  );
}
