import { useContext } from "react";
import { useParams, Link } from "react-router-dom";
import { getDoctorById } from "../services/doctorService";
import { useFetch } from "../hooks/useFetch";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { AuthContext } from "../context/AuthContext";
import { readStoredUserRole } from "../utils/doctorPortalHelpers";
import Card from "./common/Card";
import Button from "./common/Button";

export default function DoctorDetailsPage() {
  const { id } = useParams();
  const auth = useContext(AuthContext);
  const isDoctorRole = (auth?.user?.role || readStoredUserRole()) === "doctor";
  const backPath = isDoctorRole ? "/doctor-portal/directory" : "/doctors";
  const apptPath = isDoctorRole ? "/doctor-portal/appointments" : "/appointments";
  const bedsPath = isDoctorRole ? "/doctor-portal/beds" : "/emergency";

  const { data: doctor, loading, error, refetch } = useFetch(
    () => getDoctorById(id),
    [id]
  );

  useDocumentTitle(doctor?.name || `Doctor #${id}`);

  if (loading) {
    return (
      <div style={{ maxWidth: "700px", margin: "24px auto", padding: "0 16px" }}>
        <p className="doc-loading" role="status">Loading doctor details...</p>
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div style={{ maxWidth: "700px", margin: "24px auto", padding: "0 16px", textAlign: "center" }}>
        <p className="appt-error" role="alert">{error || "Doctor record not found."}</p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", marginTop: "16px" }}>
          <button type="button" className="hist-refresh-btn" onClick={refetch}>Retry</button>
          <Link to={backPath} style={{ color: "#0284c7", textDecoration: "none", fontWeight: 600, alignSelf: "center" }}>
            ← Back to Doctors
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "700px", margin: "24px auto", padding: "0 16px" }}>
      <div style={{ marginBottom: "16px" }}>
        <Link to={backPath} style={{ color: "#0284c7", textDecoration: "none", fontWeight: 600 }}>
          ← Back to All Doctors
        </Link>
      </div>

      <Card
        title={doctor.name}
        subtitle={doctor.specialty}
        icon="🩺"
        badge={`⭐ ${doctor.rating} / 5.0`}
      >
        <div style={{ margin: "16px 0", lineHeight: 1.8 }}>
          <p><strong>Doctor ID:</strong> {doctor.id}</p>
          <p><strong>Department:</strong> {doctor.specialty}</p>
          <p><strong>Clinical Experience:</strong> {doctor.experience}</p>
          {doctor.price != null && <p><strong>Consultation Fee:</strong> ₹{doctor.price}</p>}
          <p><strong>Consultation Days:</strong> Monday – Saturday</p>
          <p><strong>OPD Timings:</strong> 09:00 AM – 05:00 PM</p>
          <p><strong>Hospital Branch:</strong> MediSync Central Healthcare, Wing B</p>
        </div>

        <div style={{ display: "flex", gap: "12px", marginTop: "20px", flexWrap: "wrap" }}>
          <Link to={apptPath} state={{ selectedDoctor: doctor.name }}>
            <Button variant="primary">📅 Book Appointment Now</Button>
          </Link>
          <Link to={bedsPath}>
            <Button variant="secondary">🏥 Check Live Bed Availability</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
