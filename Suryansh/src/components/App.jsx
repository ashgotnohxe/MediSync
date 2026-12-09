
import { useState, useEffect } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate
} from "react-router-dom";

import { useSelector } from "react-redux";
import { selectTheme } from "../redux/slices/themeSlice";

import Home from "./Home";
import Auth from "./Auth";
import Navbar from "./Navbar";
import HistoryPage from "./HistoryPage";
import DoctorsPage from "./DoctorsPage";
import DoctorDetailsPage from "./DoctorDetailsPage";
import AppointmentsPage from "./AppointmentsPage";
import MedicinesPage from "./MedicinesPage";
import EmergencyPage from "./EmergencyPage";
import DoctorApp from "./DoctorApp";
import DoctorBedsPage from "./DoctorBedsPage";
import DoctorPatientsPage from "./DoctorPatientsPage";
import NotFoundPage from "./NotFoundPage";

import "../App.css";

export default function App() {
  const [username, setUsername] = useState(
    () => localStorage.getItem("cb_session")
  );

  const [role, setRole] = useState(
    () => localStorage.getItem("cb_role") || "patient"
  );

  const navigate = useNavigate();
  const location = useLocation();

  const theme = useSelector(selectTheme);

  // Sync Redux theme with DOM
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.className =
      theme === "dark" ? "dark-theme" : "light-theme";
  }, [theme]);

  // Determine active navigation page
  const currentPath = location.pathname;
  let activePage = "Home";

  if (currentPath === "/history" || currentPath === "/dashboard") {
    activePage = "History";
  } else if (currentPath.startsWith("/doctors")) {
    activePage = "Doctors";
  } else if (currentPath.startsWith("/appointments")) {
    activePage = "Appointments";
  } else if (currentPath.startsWith("/medicines")) {
    activePage = "Medicines";
  } else if (currentPath === "/emergency") {
    activePage = "Emergency";
  } else if (currentPath === "/beds") {
    activePage = "Beds";
  } else if (currentPath === "/patients") {
    activePage = "Patients";
  }

  // Login
  function handleLogin(uname, userRole) {
    const assignedRole = userRole === "doctor" ? "doctor" : "patient";

    localStorage.setItem("cb_session", uname);
    localStorage.setItem("cb_role", assignedRole);

    setUsername(uname);
    setRole(assignedRole);

    if (assignedRole === "doctor") {
      navigate("/doctor-portal");
    } else {
      navigate("/history");
    }
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem("cb_session");
    localStorage.removeItem("cb_role");

    setUsername(null);
    setRole("patient");

    navigate("/");
  }

  // Navigation
  function handleNavigate(pageName) {
    if (!username && pageName !== "Emergency" && pageName !== "Home") {
      navigate("/auth");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const routeMap = {
      History: "/history",
      Doctors: "/doctors",
      Appointments: "/appointments",
      Medicines: "/medicines",
      Emergency: "/emergency",
      Beds: "/beds",
      Patients: "/patients",
      Home: "/",
      Auth: "/auth"
    };

    navigate(routeMap[pageName] || "/history");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div
      className={`app-container ${
        theme === "dark"
          ? "dark-theme theme-dark"
          : "light-theme theme-light"
      }`}
      data-theme={theme}
    >
      {(username || location.pathname !== "/") &&
        location.pathname !== "/auth" &&
        !location.pathname.startsWith("/doctor-portal") && (
          <Navbar
            username={username}
            role={role}
            activePage={activePage}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
          />
        )}

      <main className="app-main-content">
        <Routes>

          {/* Home */}
          <Route
            path="/"
            element={
              <Home
                onGetStarted={() =>
                  navigate(
                    username
                      ? role === "doctor"
                        ? "/doctor-portal"
                        : "/history"
                      : "/auth"
                  )
                }
              />
            }
          />

          {/* Authentication */}
          <Route
            path="/auth"
            element={
              <Auth
                onLogin={handleLogin}
                onBack={() => navigate("/")}
              />
            }
          />

          {/* Emergency */}
          <Route
            path="/emergency"
            element={
              <EmergencyPage username={username || "guest"} />
            }
          />

          {/* Dashboard */}
          <Route
            path="/dashboard"
            element={
              username
                ? <HistoryPage username={username} />
                : <Navigate to="/auth" replace />
            }
          />

          {/* History */}
          <Route
            path="/history"
            element={
              username
                ? <HistoryPage username={username} />
                : <Navigate to="/auth" replace />
            }
          />

          {/* Doctors */}
          <Route
            path="/doctors"
            element={
              username
                ? <DoctorsPage username={username} />
                : <Navigate to="/auth" replace />
            }
          />

          <Route
            path="/doctors/:id"
            element={
              username
                ? <DoctorDetailsPage />
                : <Navigate to="/auth" replace />
            }
          />

          {/* Appointments */}
          <Route
            path="/appointments"
            element={
              username
                ? <AppointmentsPage username={username} />
                : <Navigate to="/auth" replace />
            }
          />

          {/* Medicines */}
          <Route
            path="/medicines"
            element={
              username
                ? <MedicinesPage username={username} />
                : <Navigate to="/auth" replace />
            }
          />

          {/* Doctor Beds */}
          <Route
            path="/beds"
            element={
              username
                ? <DoctorBedsPage />
                : <Navigate to="/auth" replace />
            }
          />

          {/* Doctor Patients */}
          <Route
            path="/patients"
            element={
              username
                ? <DoctorPatientsPage />
                : <Navigate to="/auth" replace />
            }
          />

          {/* Doctor Portal */}
          <Route
            path="/doctor-portal/*"
            element={
              !username ? (
                <Navigate to="/auth" replace />
              ) : role !== "doctor" ? (
                <Navigate to="/history" replace />
              ) : (
                <DoctorApp
                  doctorName={username}
                  onLogout={handleLogout}
                />
              )
            }
          />

          {/* 404 */}
          <Route
            path="*"
            element={<NotFoundPage />}
          />

        </Routes>
      </main>

      {/* Emergency SOS */}
      {location.pathname !== "/emergency" &&
        location.pathname !== "/auth" &&
        !location.pathname.startsWith("/doctor-portal") && (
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