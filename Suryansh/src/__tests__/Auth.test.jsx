import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Auth from "../components/Auth";
import { AuthProvider } from "../context/AuthContext";
import * as authService from "../services/authService";

jest.mock("../services/authService");

function renderAuth(props = {}) {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Auth {...props} />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe("Auth component", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  test("shows validation errors when submitting empty login form", async () => {
    const user = userEvent.setup();
    renderAuth();

    await user.click(screen.getByRole("button", { name: /login to portal/i }));

    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(authService.loginUser).not.toHaveBeenCalled();
  });

  test("validates signup fields and displays password strength indicator", async () => {
    const user = userEvent.setup();
    renderAuth();

    await user.click(screen.getByRole("tab", { name: /sign up/i }));
    await user.click(screen.getByRole("button", { name: /create patient account/i }));

    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Username is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(screen.getByText("Age is required")).toBeInTheDocument();
    expect(screen.getByText("Phone number is required")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^password/i), "Strong@123");
    expect(screen.getByTestId("password-strength")).toHaveTextContent("Strong");
  });

  test("submits valid login credentials to API and invokes onLogin", async () => {
    const onLogin = jest.fn();
    authService.loginUser.mockResolvedValue({
      accessToken: "jwt-token-123",
      user: { id: 1, username: "Rahul Verma", email: "rahul@medisync.com", role: "patient" },
    });

    const user = userEvent.setup();
    renderAuth({ onLogin });

    await user.type(screen.getByLabelText(/email address/i), "rahul@medisync.com");
    await user.type(screen.getByLabelText(/^password/i), "Secret@1");
    await user.click(screen.getByRole("button", { name: /login to portal/i }));

    await waitFor(() => {
      expect(authService.loginUser).toHaveBeenCalledWith({
        email: "rahul@medisync.com",
        password: "Secret@1",
      });
    });

    expect(onLogin).toHaveBeenCalledWith("Rahul Verma", "patient");
    expect(localStorage.getItem("mp_token")).toBe("jwt-token-123");
  });

  test("shows server error message on wrong password", async () => {
    authService.loginUser.mockRejectedValue(new Error("Incorrect password"));

    const user = userEvent.setup();
    renderAuth();

    await user.type(screen.getByLabelText(/email address/i), "rahul@medisync.com");
    await user.type(screen.getByLabelText(/^password/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: /login to portal/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Incorrect password");
    });
  });

  test("registers a new patient account via API", async () => {
    const onLogin = jest.fn();
    authService.registerUser.mockResolvedValue({
      accessToken: "new-jwt-token",
      user: { id: 5, username: "Priya", email: "priya@medisync.com", role: "patient" },
    });
    authService.syncPatientProfile.mockResolvedValue({ id: 5 });

    const user = userEvent.setup();
    renderAuth({ onLogin });

    await user.click(screen.getByRole("tab", { name: /sign up/i }));
    await user.type(screen.getByLabelText(/email address/i), "priya@medisync.com");
    await user.type(screen.getByLabelText(/username \/ full name/i), "Priya");
    await user.type(screen.getByLabelText(/^password/i), "Priya@123");
    await user.type(screen.getByLabelText(/age/i), "26");
    await user.type(screen.getByLabelText(/phone number/i), "9876543210");

    await user.click(screen.getByRole("button", { name: /create patient account/i }));

    await waitFor(() => {
      expect(authService.registerUser).toHaveBeenCalledTimes(1);
      expect(onLogin).toHaveBeenCalledWith("Priya", "patient");
    });
  });
});
