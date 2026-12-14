import { useState, useEffect, lazy, Suspense } from "react";
import { Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectTheme } from "../redux/slices/themeSlice";

import Home from "./Home";
import Auth from "./Auth";
import Navbar from "./Navbar";
import "../App.css";

// Route-level code splitting with React.lazy + Suspense
const HistoryPage = lazy(() => import("./HistoryPage"));
const DoctorsPage = lazy(() => import("./DoctorsPage"));
const DoctorDetailsPage = lazy(() => import("./DoctorDetailsPage"));
const AppointmentsPage = lazy(() => import("./AppointmentsPage"));
const MedicinesPage = lazy(() => import("./MedicinesPage"));
const EmergencyPage = lazy(() => import("./EmergencyPage"));
const DoctorApp = lazy(() => import("./DoctorApp"));
const DoctorBedsPage = lazy(() => import("./DoctorBedsPage"));
const DoctorPatientsPage = lazy(() => import("./DoctorPatientsPage"));
const NotFoundPage = lazy(() => import("./NotFoundPage"));

const ROUTE_MAP = {
  History: "/history",
  Doctors: "/doctors",
  Appointments: "/appointments",
  Medicines: "/medicines",
  Emergency: "/emergency",
  Beds: "/beds",
  Patients: "/patients",
  Home: "/",
  Auth: "/auth",
};

function getActivePage(pathname) {
  if (pathname === "/history" || pathname === "/dashboard") return "History";
  if (pathname.startsWith("/doctors")) return "Doctors";
  if (pathname.startsWith("/appointments")) return "Appointments";
  if (pathname.startsWith("/medicines")) return "Medicines";
  if (pathname === "/emergency") return "Emergency";
  if (pathname === "/beds") return "Beds";
  if (pathname === "/patients") return "Patients";
  return "Home";
}

export default function App() {
  const [username, setUsername] = useState(() => localStorage.getItem("cb_session"));
  const [role, setRole] = useState(() => localStorage.getItem("cb_role") || "patient");

  const navigate = useNavigate();
  const location = useLocation();
  const theme = useSelector(selectTheme);

  // Sync Redux theme with DOM attributes for CSS variables
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.className = theme === "dark" ? "dark-theme" : "light-theme";
  }, [theme]);

  const activePage = getActivePage(location.pathname);
  const isDoctorPortal = location.pathname.startsWith("/doctor-portal");

  function handleLogin(uname, userRole) {
    const assignedRole = userRole === "doctor" ? "doctor" : "patient";
    localStorage.setItem("cb_session", uname);
    localStorage.setItem("cb_role", assignedRole);

    setUsername(uname);
    setRole(assignedRole);
    navigate(assignedRole === "doctor" ? "/doctor-portal" : "/history");
  }

  function handleLogout() {
    localStorage.removeItem("cb_session");
    localStorage.removeItem("cb_role");
    setUsername(null);
    setRole("patient");
    navigate("/");
  }

  function handleNavigate(pageName) {
    if (!username && pageName !== "Emergency" && pageName !== "Home") {
      navigate("/auth");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigate(ROUTE_MAP[pageName] || "/history");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const protectedRoute = (element) =>
    username ? element : <Navigate to="/auth" replace />;

  return (
    <div
      className={`app-container ${theme === "dark" ? "dark-theme theme-dark" : "light-theme theme-light"}`}
      data-theme={theme}
    >
      {(username || location.pathname !== "/") &&
        location.pathname !== "/auth" &&
        !isDoctorPortal && (
          <Navbar
            username={username}
            activePage={activePage}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
          />
        )}

      <main className="app-main-content">
        <Suspense fallback={<div className="doc-loading">Loading page...</div>}>
          <Routes>
            <Route
              path="/"
              element={
                <Home
                  onGetStarted={() =>
                    navigate(username ? (role === "doctor" ? "/doctor-portal" : "/history") : "/auth")
                  }
                />
              }
            />
            <Route
              path="/auth"
              element={<Auth onLogin={handleLogin} onBack={() => navigate("/")} />}
            />
            <Route
              path="/emergency"
              element={<EmergencyPage username={username || "guest"} />}
            />
            <Route
              path="/dashboard"
              element={protectedRoute(<HistoryPage key={username} username={username} />)}
            />
            <Route
              path="/history"
              element={protectedRoute(<HistoryPage key={username} username={username} />)}
            />
            <Route
              path="/doctors"
              element={protectedRoute(<DoctorsPage key={username} username={username} />)}
            />
            <Route path="/doctors/:id" element={protectedRoute(<DoctorDetailsPage />)} />
            <Route
              path="/appointments"
              element={protectedRoute(<AppointmentsPage key={username} username={username} />)}
            />
            <Route
              path="/medicines"
              element={protectedRoute(<MedicinesPage key={username} username={username} />)}
            />
            <Route path="/beds" element={protectedRoute(<DoctorBedsPage />)} />
            <Route path="/patients" element={protectedRoute(<DoctorPatientsPage />)} />
            <Route
              path="/doctor-portal/*"
              element={
                !username ? (
                  <Navigate to="/auth" replace />
                ) : role !== "doctor" ? (
                  <Navigate to="/history" replace />
                ) : (
                  <DoctorApp doctorName={username} onLogout={handleLogout} />
                )
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      {location.pathname !== "/emergency" &&
        location.pathname !== "/auth" &&
        !isDoctorPortal && (
          <button
            className="floating-sos-btn"
            onClick={() => navigate("/emergency")}
            title="Quick Emergency & Ambulance SOS"
          >
            🆘 SOS
          </button>
        )}
    </div>
  );
}
