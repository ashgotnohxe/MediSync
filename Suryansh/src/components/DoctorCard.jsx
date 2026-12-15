import { memo } from "react";

// Memoized card so unchanged doctor items don't re-render on unrelated state updates.
const DoctorCard = memo(function DoctorCard({ doctor, onViewProfile, onConsult }) {
  return (
    <div className="doc-card">
      <div className="doc-card-top">
        <div className="doc-avatar">🧑‍⚕️</div>
        <div>
          <h3 className="doc-name">{doctor.name}</h3>
          <p className="doc-spec">{doctor.specialty}</p>
          <p className="doc-exp">{doctor.experience} exp · ⭐ {doctor.rating}</p>
        </div>
      </div>
      <div className="doc-card-bottom">
        <span className="doc-price">₹{doctor.price} / consult</span>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            className="modal-cancel-btn"
            style={{ width: "auto", padding: "6px 14px", fontSize: "13px" }}
            onClick={() => onViewProfile(doctor)}
          >
            Profile
          </button>
          <button className="doc-call-btn" onClick={() => onConsult(doctor)}>
            Consult Now
          </button>
        </div>
      </div>
    </div>
  );
});

export default DoctorCard;
