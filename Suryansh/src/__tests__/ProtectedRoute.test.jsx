import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import { AuthContext } from "../context/AuthContext";

function renderWithAuth({ isAuthenticated, user = null, initialRoute = "/history" }) {
  return render(
    <AuthContext.Provider
      value={{
        user,
        token: isAuthenticated ? "mock-token" : null,
        loading: false,
        error: "",
        isAuthenticated,
        login: jest.fn(),
        signup: jest.fn(),
        logout: jest.fn(),
        setError: jest.fn(),
      }}
    >
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/auth" element={<div>Auth Login Page</div>} />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <div>Patient History Content</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor-portal"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <div>Doctor Portal Content</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("ProtectedRoute", () => {
  test("redirects unauthenticated user to /auth", () => {
    renderWithAuth({ isAuthenticated: false, initialRoute: "/history" });
    expect(screen.getByText("Auth Login Page")).toBeInTheDocument();
  });

  test("renders protected content for authenticated patient", () => {
    renderWithAuth({
      isAuthenticated: true,
      user: { username: "Rahul", role: "patient" },
      initialRoute: "/history",
    });
    expect(screen.getByText("Patient History Content")).toBeInTheDocument();
  });

  test("redirects patient away from doctor-only route", () => {
    renderWithAuth({
      isAuthenticated: true,
      user: { username: "Rahul", role: "patient" },
      initialRoute: "/doctor-portal",
    });
    expect(screen.getByText("Patient History Content")).toBeInTheDocument();
  });

  test("allows doctor to access doctor-only route", () => {
    renderWithAuth({
      isAuthenticated: true,
      user: { username: "Dr. Sen", role: "doctor" },
      initialRoute: "/doctor-portal",
    });
    expect(screen.getByText("Doctor Portal Content")).toBeInTheDocument();
  });
});
