import { useEffect } from "react";
import { getDoctorProfileDetails } from "../utils/consultationHelper";

// Modal displaying a doctor's OPD schedule, branch, and consultation fee
export default function DoctorProfileModal({ doctor, onClose, onConsult }) {
  useEffect(() => {
    if (!doctor) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [doctor, onClose]);

  if (!doctor) return null;

  const details = getDoctorProfileDetails(doctor);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: "480px" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
          <div>
            <h3 className="modal-title">{doctor.name}</h3>
            <p style={{ color: "#0284c7", fontSize: "14px", fontWeight: 600 }}>{doctor.specialty}</p>
          </div>
          <span style={{ fontWeight: 700, fontSize: "13px" }}>⭐ {doctor.rating} / 5.0</span>
        </div>

        <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "14px 0" }} />

        <div style={{ fontSize: "14px", lineHeight: "1.9" }}>
          <p><strong>Doctor ID:</strong> {doctor.id}</p>
          <p><strong>Department:</strong> {doctor.specialty}</p>
          <p><strong>Clinical Experience:</strong> {doctor.experience}</p>
          <p><strong>Consultation Days:</strong> {details.days}</p>
          <p><strong>OPD Timings:</strong> {details.timing}</p>
          <p><strong>Hospital Branch:</strong> {details.branch}</p>
          <p><strong>Consultation Fee:</strong> ₹{doctor.price}</p>
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
          <button className="modal-pay-btn" style={{ flex: 1 }} onClick={() => onConsult(doctor)}>
            Consult Now
          </button>
          <button className="modal-cancel-btn" style={{ flex: 1 }} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
