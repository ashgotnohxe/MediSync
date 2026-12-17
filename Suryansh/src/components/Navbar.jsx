import React, { useState, useCallback } from "react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

const NAV_LINKS = [
  { key: "History", label: "Dashboard", icon: "📜" },
  { key: "Doctors", label: "Doctors", icon: "🩺" },
  { key: "Appointments", label: "Appointments", icon: "📅" },
  { key: "Medicines", label: "Medicines", icon: "💊" },
  { key: "Emergency", label: "Emergency", icon: "🆘" },
];

export default function Navbar({
  username: propUsername,
  role: propRole,
  activePage,
  onNavigate,
  onLogout: propOnLogout,
}) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const displayName = propUsername !== undefined ? propUsername : user?.username;
  const displayRole = propRole !== undefined ? propRole : user?.role;

  const handleLinkClick = useCallback(
    (linkName) => {
      setMenuOpen(false);
      if (!displayName && linkName !== "Emergency") {
        onNavigate("Auth");
      } else {
        onNavigate(linkName);
      }
    },
    [displayName, onNavigate]
  );

  const handleLogoutClick = useCallback(() => {
    setMenuOpen(false);
    if (propOnLogout) {
      propOnLogout();
    } else {
      logout();
      onNavigate("Home");
    }
  }, [propOnLogout, logout, onNavigate]);

  return (
    <nav className="app-nav" aria-label="Main Navigation">
      <div className="app-nav-brand-row">
        <div
          className="home-logo"
          onClick={() => onNavigate(displayName ? "History" : "Home")}
          style={{ cursor: "pointer" }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && onNavigate(displayName ? "History" : "Home")}
        >
          <div className="home-logo-icon">+</div>
          <div>
            <div className="home-logo-text">MediSync</div>
            <div className="app-nav-subtitle">Hospital Patient Portal</div>
          </div>
        </div>

        <button
          type="button"
          className="nav-mobile-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      <div className={`app-nav-links ${menuOpen ? "open" : ""}`}>
        {NAV_LINKS.map((item) => (
          <button
            type="button"
            key={item.key}
            onClick={() => handleLinkClick(item.key)}
            className={`app-nav-link ${activePage === item.key ? "active" : ""}`}
            title={!displayName && item.key !== "Emergency" ? "Login required" : ""}
          >
            <span aria-hidden="true">{item.icon} </span>
            {item.label}
          </button>
        ))}
      </div>

      <div className={`app-nav-right ${menuOpen ? "open" : ""}`}>
        <button
          type="button"
          id="theme-toggle-btn"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={`Currently ${theme === "dark" ? "Dark" : "Light"} mode. Click to switch to ${theme === "dark" ? "Light" : "Dark"} mode.`}
          aria-label={`Toggle theme (currently ${theme})`}
        >
          <span className="theme-toggle-icon" aria-hidden="true">
            {theme === "dark" ? "☀️" : "🌙"}
          </span>
          <span className="theme-toggle-label">
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </span>
        </button>

        {displayName ? (
          <>
            <span className="app-nav-user">
              👤 {displayName}
              {displayRole && (
                <span className="app-nav-role-badge">
                  {displayRole === "doctor" ? "Doctor" : "Patient"}
                </span>
              )}
            </span>
            <button type="button" className="app-nav-logout" onClick={handleLogoutClick}>
              Logout
            </button>
          </>
        ) : (
          <button
            type="button"
            className="app-nav-logout"
            onClick={() => onNavigate("Auth")}
            style={{ background: "#0284c7", color: "#ffffff", border: "none" }}
          >
            Sign In / Login
          </button>
        )}
      </div>
    </nav>
  );
}
