import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth, isTokenExpired } from "../context/AuthContext";
import * as authService from "../services/authService";

jest.mock("../services/authService");

function makeJwt(payload) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

function AuthConsumerProbe() {
  const { user, token, isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? "logged-in" : "logged-out"}</div>
      <div data-testid="auth-user">{user ? `${user.username}:${user.role}` : "none"}</div>
      <div data-testid="auth-token">{token || "no-token"}</div>
      <button
        onClick={() =>
          login({ email: "rahul@medisync.com", password: "Password1!", expectedRole: "patient" })
        }
      >
        Do Login
      </button>
      <button onClick={logout}>Do Logout</button>
    </div>
  );
}

describe("AuthContext", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  test("logs in via API, stores JWT token without password, and logs out cleanly", async () => {
    const validToken = makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    authService.loginUser.mockResolvedValue({
      accessToken: validToken,
      user: {
        id: 1,
        username: "Rahul Verma",
        email: "rahul@medisync.com",
        password: "Password1!",
        role: "patient",
      },
    });

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId("auth-status")).toHaveTextContent("logged-out");

    await user.click(screen.getByRole("button", { name: /do login/i }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent("logged-in");
    });

    expect(screen.getByTestId("auth-user")).toHaveTextContent("Rahul Verma:patient");
    expect(localStorage.getItem("mp_token")).toBe(validToken);

    const savedUser = JSON.parse(localStorage.getItem("mp_user"));
    expect(savedUser.password).toBeUndefined();
    expect(savedUser.username).toBe("Rahul Verma");

    await user.click(screen.getByRole("button", { name: /do logout/i }));

    expect(screen.getByTestId("auth-status")).toHaveTextContent("logged-out");
    expect(localStorage.getItem("mp_token")).toBeNull();
    expect(localStorage.getItem("mp_user")).toBeNull();
  });

  test("rejects login when account role does not match selected role tab", async () => {
    const validToken = makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    authService.loginUser.mockResolvedValue({
      accessToken: validToken,
      user: { id: 2, username: "Dr. Sen", email: "sen@medisync.com", role: "doctor" },
    });

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>
    );

    await user.click(screen.getByRole("button", { name: /do login/i }));

    await waitFor(() => {
      expect(authService.loginUser).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId("auth-status")).toHaveTextContent("logged-out");
  });

  test("clears expired JWT token automatically on mount", () => {
    const expiredToken = makeJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
    localStorage.setItem("mp_token", expiredToken);
    localStorage.setItem("mp_user", JSON.stringify({ username: "Old User", role: "patient" }));

    expect(isTokenExpired(expiredToken)).toBe(true);

    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId("auth-status")).toHaveTextContent("logged-out");
    expect(localStorage.getItem("mp_token")).toBeNull();
  });
});
