import { NavLink } from "react-router-dom";

const DOCTOR_NAV = [
  { to: "/doctor-portal", label: "Dashboard", icon: "📊", end: true },
  { to: "/doctor-portal/appointments", label: "Appts Queue", icon: "📅" },
  { to: "/doctor-portal/patients", label: "Patients", icon: "👥" },
  { to: "/doctor-portal/beds", label: "Beds Management", icon: "🛏️" },
  { to: "/doctor-portal/directory", label: "Directory", icon: "🩺" },
];

// DoctorNavbar: Navigation bar child component for the Doctor Portal
// Receives doctorName and onLogout as props from parent Layout
function DoctorNavbar({ doctorName, onLogout }) {
  return (
    <header className="doc-top-nav">
      {/* Brand logo & title */}
      <div className="home-logo">
        <div className="home-logo-icon">+</div>
        <div>
          <div className="home-logo-text">MediSync Doctor</div>
          <div style={{ fontSize: "11px", color: "#64748b" }}>Hospital Administration</div>
        </div>
      </div>

      {/* NavLink buttons with active styling via className callback */}
      <nav className="doc-top-tabs">
        {DOCTOR_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `doc-tab-btn ${isActive ? "active" : ""}`}
            style={{ textDecoration: "none" }}
          >
            <span>{item.icon}</span> {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Doctor profile info & logout button */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <span style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>
          🧑‍⚕️ {doctorName || "Dr. Staff"}
        </span>
        <button className="app-nav-logout" onClick={onLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}

export default DoctorNavbar;
