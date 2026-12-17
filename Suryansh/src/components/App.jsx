import { useEffect, useCallback, lazy, Suspense } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
} from "react-router-dom";

import { useSelector } from "react-redux";
import { selectTheme } from "../redux/slices/themeSlice";
import { useAuth } from "../context/AuthContext";

import Home from "./Home";
import Auth from "./Auth";
import Navbar from "./Navbar";
import ProtectedRoute from "./ProtectedRoute";
import ErrorBoundary from "./common/ErrorBoundary";

import "../App.css";

// Route-level code splitting (React.lazy + Suspense)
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

function PageLoader() {
  return (
    <div className="doc-loading" role="status">
      Loading page...
    </div>
  );
}

export default function App() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useSelector(selectTheme);

  const username = isAuthenticated ? user?.username : null;
  const role = user?.role || "patient";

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

  const handleLoginSuccess = useCallback(
    (_uname, assignedRole) => {
      navigate(assignedRole === "doctor" ? "/doctor-portal" : "/history");
    },
    [navigate]
  );

  const handleLogout = useCallback(() => {
    logout();
    navigate("/");
  }, [logout, navigate]);

  const handleNavigate = useCallback(
    (pageName) => {
      if (!isAuthenticated && pageName !== "Emergency" && pageName !== "Home") {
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
        Auth: "/auth",
      };

      navigate(routeMap[pageName] || "/history");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [isAuthenticated, navigate]
  );

  return (
    <div
      className={`app-container ${
        theme === "dark"
          ? "dark-theme theme-dark"
          : "light-theme theme-light"
      }`}
      data-theme={theme}
    >
      {(isAuthenticated || location.pathname !== "/") &&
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
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
            {/* Public Routes */}
            <Route
              path="/"
              element={
                <Home
                  onGetStarted={() =>
                    navigate(
                      isAuthenticated
                        ? role === "doctor"
                          ? "/doctor-portal"
                          : "/history"
                        : "/auth"
                    )
                  }
                />
              }
            />

            <Route
              path="/auth"
              element={
                <Auth
                  onLogin={handleLoginSuccess}
                  onBack={() => navigate("/")}
                />
              }
            />

            <Route
              path="/emergency"
              element={<EmergencyPage username={username || "guest"} />}
            />

            {/* Authenticated Patient Routes */}
            <Route element={<ProtectedRoute />}>
              <Route
                path="/dashboard"
                element={<HistoryPage username={username} />}
              />
              <Route
                path="/history"
                element={<HistoryPage username={username} />}
              />
              <Route
                path="/doctors"
                element={<DoctorsPage username={username} />}
              />
              <Route
                path="/doctors/:id"
                element={<DoctorDetailsPage />}
              />
              <Route
                path="/appointments"
                element={<AppointmentsPage username={username} />}
              />
              <Route
                path="/medicines"
                element={<MedicinesPage username={username} />}
              />
              <Route path="/beds" element={<DoctorBedsPage />} />
              <Route path="/patients" element={<DoctorPatientsPage />} />
            </Route>

            {/* Role-Restricted Doctor Portal */}
            <Route
              path="/doctor-portal/*"
              element={
                <ProtectedRoute allowedRoles={["doctor"]}>
                  <DoctorApp
                    doctorName={username}
                    onLogout={handleLogout}
                  />
                </ProtectedRoute>
              }
            />

            {/* 404 Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Emergency SOS */}
      {location.pathname !== "/emergency" &&
        location.pathname !== "/auth" &&
        !location.pathname.startsWith("/doctor-portal") && (
          <button
            type="button"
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
