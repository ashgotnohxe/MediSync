import { NavLink } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";

const DOCTOR_NAV = [
  { to: "/doctor-portal", label: "Dashboard", icon: "📊", end: true },
  { to: "/doctor-portal/appointments", label: "Appointments", icon: "📅" },
  { to: "/doctor-portal/patients", label: "Patients", icon: "👥" },
  { to: "/doctor-portal/directory", label: "Doctors", icon: "🩺" },
  { to: "/doctor-portal/medicines", label: "Medicines", icon: "💊" },
  { to: "/doctor-portal/beds", label: "Emergency & Beds", icon: "🛏️" },
  { to: "/doctor-portal/history", label: "History", icon: "📜" },
];

function DoctorNavbar({ doctorName, onLogout }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="doc-top-nav">
      <div className="home-logo">
        <div className="home-logo-icon">+</div>
        <div>
          <div className="home-logo-text">MediSync Doctor</div>
          <div style={{ fontSize: "11px", color: "var(--theme-text-muted)" }}>
            Hospital Administration
          </div>
        </div>
      </div>

      <nav className="doc-top-tabs" aria-label="Doctor Portal Navigation">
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

      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode`}
          aria-label={`Toggle theme (currently ${theme})`}
        >
          <span className="theme-toggle-icon" aria-hidden="true">
            {theme === "dark" ? "☀️" : "🌙"}
          </span>
          <span className="theme-toggle-label">
            {theme === "dark" ? "Light" : "Dark"}
          </span>
        </button>

        <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--theme-text-secondary)" }}>
          🧑‍⚕️ {doctorName || "Dr. Staff"}
        </span>
        <button type="button" className="app-nav-logout" onClick={onLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}

export default DoctorNavbar;
