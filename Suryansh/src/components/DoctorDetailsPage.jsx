import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { getDoctorById } from "../services/doctorService";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import Card from "./common/Card";
import Button from "./common/Button";

export default function DoctorDetailsPage() {
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchDoctor() {
      setLoading(true);
      setError("");
      try {
        const data = await getDoctorById(id);
        if (!cancelled) {
          setDoctor(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Could not load doctor details.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchDoctor();
    return () => {
      cancelled = true;
    };
  }, [id, reloadCount]);

  useDocumentTitle(doctor ? doctor.name : "Doctor Details");

  if (loading) {
    return (
      <div style={{ maxWidth: "700px", margin: "24px auto", padding: "0 16px" }}>
        <p className="doc-loading">Loading doctor details...</p>
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div style={{ maxWidth: "700px", margin: "24px auto", padding: "0 16px", textAlign: "center" }}>
        <p className="appt-error">{error || "Doctor not found."}</p>
        <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginTop: "12px" }}>
          <Button variant="primary" onClick={() => setReloadCount((c) => c + 1)}>
            Retry
          </Button>
          <Link to="/doctors">
            <Button variant="secondary">Back to Doctors</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "700px", margin: "24px auto", padding: "0 16px" }}>
      <div style={{ marginBottom: "16px" }}>
        <Link to="/doctors" style={{ color: "#0284c7", textDecoration: "none", fontWeight: 600 }}>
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
          <p><strong>Consultation Fee:</strong> ₹{doctor.price}</p>
          <p><strong>Consultation Days:</strong> Monday – Saturday</p>
          <p><strong>OPD Timings:</strong> 09:00 AM – 05:00 PM</p>
          <p><strong>Hospital Branch:</strong> MediSync Central Healthcare, Wing B</p>
        </div>

        <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
          <Link to="/appointments">
            <Button variant="primary">📅 Book Appointment Now</Button>
          </Link>
          <Link to="/emergency">
            <Button variant="secondary">🏥 Check Live Bed Availability</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
