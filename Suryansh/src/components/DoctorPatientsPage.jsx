import { useContext, useEffect, useMemo, useRef, useState, useCallback, memo, lazy, Suspense } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import { AuthContext } from "../context/AuthContext";
import {
  getPatients,
  createPatient,
  updatePatient,
  deletePatient,
} from "../services/patientService";
import { BLOOD_GROUPS, readStoredUserRole } from "../utils/doctorPortalHelpers";

const PatientRecordsModal = lazy(() => import("./PatientRecordsModal"));

const PATIENTS_PAGE_SIZE = 6;

const PatientCard = memo(function PatientCard({
  patient,
  onViewRecords,
  onBookAppointment,
  onEdit,
  onDelete,
}) {
  return (
    <div className="card patient-card">
      <div className="card-header">
        <h3>{patient.name}</h3>
        <span className="badge sky-badge">{patient.bloodGroup || "N/A"}</span>
      </div>
      <div className="card-body">
        <p><strong>Age:</strong> {patient.age || "Unknown"}</p>
        <p><strong>Phone:</strong> {patient.phone || "No contact"}</p>
      </div>
      <div className="emg3-controls" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="doc-queue-action-btn"
          onClick={() => onViewRecords(patient)}
        >
          📂 View Records
        </button>
        <button
          type="button"
          className="hist-refresh-btn"
          onClick={() => onBookAppointment(patient)}
        >
          📅 Book Appt
        </button>
        <button
          type="button"
          className="hist-refresh-btn"
          onClick={() => onEdit(patient)}
          aria-label={`Edit ${patient.name}`}
        >
          Edit
        </button>
        <button
          type="button"
          className="emg3-btn emg3-btn-red"
          onClick={() => onDelete(patient)}
          aria-label={`Delete ${patient.name}`}
        >
          Delete
        </button>
      </div>
    </div>
  );
});

function PatientDialog({ mode, patient, onCancel, onSaved }) {
  const dialogRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isDeleting = mode === "delete";

  const titles = { add: "Add patient", edit: "Edit patient", delete: "Delete patient" };

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    let patientData;
    if (!isDeleting) {
      const form = new FormData(event.currentTarget);
      const name = form.get("name").trim();
      const phone = form.get("phone").trim();
      const age = form.get("age");

      if (!name) {
        setError("Enter the patient's name.");
        return;
      }
      if (phone && !/^\+?\d{10,15}$/.test(phone.replace(/[\s()-]/g, ""))) {
        setError("Enter a valid phone number with 10 to 15 digits.");
        return;
      }
      patientData = {
        name,
        phone,
        age: age ? Number(age) : null,
        bloodGroup: form.get("bloodGroup"),
      };
    }

    setSaving(true);
    setError("");
    try {
      if (isDeleting) {
        await deletePatient(patient.id);
        onSaved("Patient deleted.");
      } else if (mode === "edit") {
        await updatePatient(patient.id, patientData);
        onSaved("Patient updated.");
      } else {
        await createPatient(patientData);
        onSaved("Patient added.");
      }
    } catch (err) {
      setError(err.message || "Could not save the change. Please try again.");
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-box"
      style={{ width: "calc(100% - 2rem)" }}
      aria-labelledby="patient-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onCancel();
      }}
    >
      <h3 id="patient-dialog-title" className="modal-title">{titles[mode]}</h3>
      <form onSubmit={handleSubmit}>
        {isDeleting ? (
          <p>Delete <strong>{patient.name}</strong> from the patient registry?</p>
        ) : (
          <fieldset disabled={saving} style={{ border: 0, margin: 0, padding: 0 }}>
            <label className="auth-label" htmlFor="patient-name">Name</label>
            <input
              className="auth-input"
              id="patient-name"
              name="name"
              defaultValue={patient?.name}
              required
            />

            <label className="auth-label" htmlFor="patient-age">Age</label>
            <input
              className="auth-input"
              id="patient-age"
              name="age"
              type="number"
              min="1"
              max="120"
              defaultValue={patient?.age ?? ""}
            />

            <label className="auth-label" htmlFor="patient-phone">Phone</label>
            <input
              className="auth-input"
              id="patient-phone"
              name="phone"
              type="tel"
              defaultValue={patient?.phone}
            />

            <label className="auth-label" htmlFor="patient-blood-group">Blood group</label>
            <select
              className="auth-input"
              id="patient-blood-group"
              name="bloodGroup"
              defaultValue={patient?.bloodGroup || ""}
            >
              <option value="">Unknown</option>
              {BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
          </fieldset>
        )}

        {error && <p className="appt-error" role="alert">{error}</p>}
        <div className="emg3-controls">
          <button type="button" className="hist-refresh-btn" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className={isDeleting ? "emg3-btn emg3-btn-red" : "emg3-btn"} disabled={saving}>
            {saving ? "Saving..." : titles[mode]}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function PatientsPage() {
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useFetch(() => getPatients(), []);
  const [searchTerm, setSearchTerm] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [recordsPatient, setRecordsPatient] = useState(null);
  const [notice, setNotice] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const patients = useMemo(() => data || [], [data]);

  const filteredPatients = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    const list = patients.filter((patient) => {
      const nameMatches = (patient.name || "").toLowerCase().includes(term);
      const phoneMatches = String(patient.phone ?? "").includes(term);
      const groupMatches = !bloodGroup || patient.bloodGroup === bloodGroup;
      return (nameMatches || phoneMatches) && groupMatches;
    });

    return [...list].sort((first, second) => {
      if (sortBy === "age") {
        const firstAge = Number(first.age || Infinity);
        const secondAge = Number(second.age || Infinity);
        if (firstAge !== secondAge) return firstAge - secondAge;
      } else if (sortBy === "ageDesc") {
        const firstAge = Number(first.age || 0);
        const secondAge = Number(second.age || 0);
        if (firstAge !== secondAge) return secondAge - firstAge;
      }
      return (first.name || "").localeCompare(second.name || "");
    });
  }, [patients, debouncedSearch, bloodGroup, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / PATIENTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPatients = useMemo(
    () =>
      filteredPatients.slice(
        (safePage - 1) * PATIENTS_PAGE_SIZE,
        safePage * PATIENTS_PAGE_SIZE
      ),
    [filteredPatients, safePage]
  );

  const openDialog = useCallback((mode, patient) => {
    setNotice("");
    setDialog({ mode, patient });
  }, []);

  const handleEditPatient = useCallback(
    (patient) => openDialog("edit", patient),
    [openDialog]
  );

  const handleDeletePatient = useCallback(
    (patient) => openDialog("delete", patient),
    [openDialog]
  );

  const handleSaved = useCallback(
    (message) => {
      setDialog(null);
      setNotice(message);
      refetch();
    },
    [refetch]
  );

  const handleBookAppointment = useCallback(
    (patient) => {
      setRecordsPatient(null);
      navigate("/doctor-portal/appointments", {
        state: { selectedPatient: patient.name },
      });
    },
    [navigate]
  );

  return (
    <div className="page-container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ margin: "0 0 8px" }}>Registered Patients</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link
            to="/doctor-portal/register-patient"
            className="hist-refresh-btn"
            style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
          >
            📋 Full Registration Form
          </Link>
          <button type="button" className="emg3-btn" onClick={() => openDialog("add")}>
            + Add patient
          </button>
        </div>
      </div>

      {loading && <p role="status" className="doc-loading">⏳ Loading patients...</p>}
      {error && (
        <div className="empty-state">
          <p role="alert">Could not load patients. {error}</p>
          <button type="button" className="hist-refresh-btn" onClick={refetch}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="emg3-controls">
            <input
              className="emg3-input emg3-search"
              type="search"
              aria-label="Search by name or phone"
              placeholder="🔍 Search by name or phone..."
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setPage(1);
              }}
            />
            <select
              className="emg3-select"
              aria-label="Filter by blood group"
              value={bloodGroup}
              onChange={(event) => {
                setBloodGroup(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
            <select
              className="emg3-select"
              aria-label="Sort patients"
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setPage(1);
              }}
            >
              <option value="name">Name A–Z</option>
              <option value="age">Age (youngest first)</option>
              <option value="ageDesc">Age (oldest first)</option>
            </select>
          </div>

          {filteredPatients.length === 0 && (
            <div className="empty-state">
              <p>{patients.length ? "No patients match your filters." : "No patients registered yet."}</p>
            </div>
          )}

          <div className="card-list">
            {paginatedPatients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                onViewRecords={setRecordsPatient}
                onBookAppointment={handleBookAppointment}
                onEdit={handleEditPatient}
                onDelete={handleDeletePatient}
              />
            ))}
          </div>

          {filteredPatients.length > PATIENTS_PAGE_SIZE && (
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

      {dialog && (
        <PatientDialog {...dialog} onCancel={() => setDialog(null)} onSaved={handleSaved} />
      )}
      {recordsPatient && (
        <Suspense fallback={<div className="modal-overlay"><div className="modal-box">Loading patient records...</div></div>}>
          <PatientRecordsModal
            patient={recordsPatient}
            onClose={() => setRecordsPatient(null)}
            onBookAppointment={handleBookAppointment}
          />
        </Suspense>
      )}
      {notice && <div className="emg3-toast" role="status">{notice}</div>}
    </div>
  );
}

export default function DoctorPatientsPage() {
  const auth = useContext(AuthContext);
  const role = auth?.user?.role || readStoredUserRole();
  if (role !== "doctor") {
    return <Navigate to="/history" replace />;
  }
  return <PatientsPage />;
}
