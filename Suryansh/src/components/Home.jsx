import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { getAppointments } from "../services/appointmentService";
import { getHistory } from "../services/historyService";

const FEATURES = [
  {
    icon: "🩺",
    title: "Talk to a Doctor",
    desc: "Voice, video, and chat consults with verified doctors, right from home.",
    route: "/doctors",
  },
  {
    icon: "📅",
    title: "Book Appointments",
    desc: "Pick a convenient time slot and instantly queue your consultation visit.",
    route: "/appointments",
  },
  {
    icon: "💊",
    title: "Order Medicines",
    desc: "Get symptom-based medicine recommendations and 5-minute home delivery.",
    route: "/medicines",
  },
  {
    icon: "🚑",
    title: "Emergency & Beds",
    desc: "Check real-time hospital bed availability and dispatch instant SOS alerts.",
    route: "/emergency",
  },
];

function FeatureCard({ icon, title, desc, onClick }) {
  return (
    <article
      className="home-feature-card"
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      <div className="home-feature-icon" aria-hidden="true">
        {icon}
      </div>
      <h2 className="home-feature-title">{title}</h2>
      <p className="home-feature-desc">{desc}</p>
    </article>
  );
}

export default function Home({ onGetStarted }) {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState({ appointments: 0, consultations: 0 });
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !user?.username) return;

    let cancelled = false;

    async function fetchPatientSummary() {
      setLoadingStats(true);
      setStatsError("");
      try {
        const [appts, consults] = await Promise.all([
          getAppointments({ patient: user.username }),
          getHistory(user.username),
        ]);
        if (!cancelled) {
          setSummary({
            appointments: Array.isArray(appts) ? appts.length : 0,
            consultations: Array.isArray(consults) ? consults.length : 0,
          });
        }
      } catch {
        if (!cancelled) {
          setStatsError("Could not load live summary from server.");
        }
      } finally {
        if (!cancelled) {
          setLoadingStats(false);
        }
      }
    }

    fetchPatientSummary();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.username, reloadCount]);

  function handleGetStarted() {
    if (onGetStarted) {
      onGetStarted();
      return;
    }
    if (isAuthenticated) {
      navigate(user?.role === "doctor" ? "/doctor-portal" : "/history");
    } else {
      navigate("/auth");
    }
  }

  const ctaLabel = isAuthenticated
    ? user?.role === "doctor"
      ? "Open Doctor Portal"
      : "Go to Dashboard"
    : "Get Started — It's Free";

  return (
    <div className="home-page">
      <header className="home-nav">
        <div className="home-logo">
          <div className="home-logo-icon">+</div>
          <span className="home-logo-text">MediSync</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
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
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </span>
          </button>
          <button type="button" className="home-signin" onClick={handleGetStarted}>
            {isAuthenticated ? `Hi, ${user?.username}` : "Sign In / Portal"}
          </button>
        </div>
      </header>

      <main className="home-hero">
        <span className="home-badge">HEALTHCARE, ON YOUR TIME</span>

        <h1 className="home-title">
          A doctor, a pharmacy and an ambulance —{" "}
          <span className="home-title-accent">one tap away.</span>
        </h1>

        <p className="home-subtitle">
          MediSync connects you to real-time doctor consultations, instant appointment booking,
          fast medicine delivery, and live hospital bed emergency support.
        </p>

        {isAuthenticated && user && (
          <section className="home-patient-card" aria-label="Logged-in Patient Information">
            <div className="home-patient-header">
              <div>
                <h2 className="home-patient-title">Welcome, {user.username}</h2>
                <p className="home-patient-meta">
                  {user.email} · Role: <strong>{user.role}</strong>
                  {user.bloodGroup ? ` · Blood Group: ${user.bloodGroup}` : ""}
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="hist-refresh-btn"
                  onClick={() => navigate("/doctors")}
                >
                  Browse Doctors
                </button>
                <button
                  type="button"
                  className="hist-refresh-btn"
                  onClick={() => navigate("/history")}
                >
                  View History
                </button>
              </div>
            </div>

            {loadingStats ? (
              <p style={{ fontSize: "13px", color: "var(--theme-text-muted)", marginTop: "8px" }}>
                Loading your activity summary...
              </p>
            ) : statsError ? (
              <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "10px" }}>
                <span className="appt-error" style={{ margin: 0 }}>{statsError}</span>
                <button
                  type="button"
                  className="hist-refresh-btn"
                  onClick={() => setReloadCount((c) => c + 1)}
                >
                  Retry
                </button>
              </div>
            ) : (
              <p style={{ fontSize: "13px", color: "var(--theme-text-secondary)", marginTop: "8px" }}>
                Saved Appointments: <strong>{summary.appointments}</strong> · Consultations:{" "}
                <strong>{summary.consultations}</strong>
              </p>
            )}
          </section>
        )}

        <svg viewBox="0 0 600 140" className="heartbeat-svg" aria-hidden="true">
          <path
            className="heartbeat-path"
            d="M0,70 L110,70 L140,20 L170,120 L200,45 L225,70 L340,70 L365,10 L392,130 L420,70 L600,70"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle className="heartbeat-dot" cx="392" cy="130" r="5" fill="#0284c7" />
        </svg>

        <div style={{ display: "flex", gap: "12px", marginTop: "24px", flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" className="home-cta" onClick={handleGetStarted}>
            {ctaLabel}
          </button>
        </div>

        <section className="home-features" aria-label="Platform Features">
          {FEATURES.map((item) => (
            <FeatureCard
              key={item.title}
              icon={item.icon}
              title={item.title}
              desc={item.desc}
              onClick={() => navigate(isAuthenticated || item.route === "/emergency" ? item.route : "/auth")}
            />
          ))}
        </section>
      </main>

      <footer className="home-footer">
        <p>© {new Date().getFullYear()} MediSync Healthcare Portal · 24x7 Patient &amp; Hospital Support</p>
      </footer>
    </div>
  );
}
