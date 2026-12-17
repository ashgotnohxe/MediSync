import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "../redux/store";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthContext } from "../context/AuthContext";
import Home from "../components/Home";
import * as appointmentService from "../services/appointmentService";
import * as historyService from "../services/historyService";

jest.mock("../services/appointmentService");
jest.mock("../services/historyService");

function renderHome({ isAuthenticated = false, user = null, onGetStarted } = {}) {
  return render(
    <Provider store={store}>
      <ThemeProvider>
        <AuthContext.Provider
          value={{
            user,
            token: isAuthenticated ? "tok" : null,
            loading: false,
            error: "",
            isAuthenticated,
            login: jest.fn(),
            signup: jest.fn(),
            logout: jest.fn(),
            setError: jest.fn(),
          }}
        >
          <MemoryRouter>
            <Home onGetStarted={onGetStarted} />
          </MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>
    </Provider>
  );
}

describe("Home component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    appointmentService.getAppointments.mockResolvedValue([]);
    historyService.getHistory.mockResolvedValue([]);
  });

  test("renders hero content and all four feature cards", () => {
    renderHome();
    expect(screen.getByText(/one tap away/i)).toBeInTheDocument();
    expect(screen.getByText("Talk to a Doctor")).toBeInTheDocument();
    expect(screen.getByText("Book Appointments")).toBeInTheDocument();
    expect(screen.getByText("Order Medicines")).toBeInTheDocument();
    expect(screen.getByText("Emergency & Beds")).toBeInTheDocument();
  });

  test("triggers onGetStarted when CTA button is clicked", async () => {
    const onGetStarted = jest.fn();
    const user = userEvent.setup();
    renderHome({ onGetStarted });

    await user.click(screen.getByRole("button", { name: /get started/i }));
    expect(onGetStarted).toHaveBeenCalledTimes(1);
  });

  test("shows logged-in patient info and activity summary", async () => {
    appointmentService.getAppointments.mockResolvedValue([{ id: 1 }]);
    historyService.getHistory.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    renderHome({
      isAuthenticated: true,
      user: { username: "Rahul", email: "rahul@medisync.com", role: "patient", bloodGroup: "O+" },
    });

    expect(screen.getByRole("button", { name: /go to dashboard/i })).toBeInTheDocument();
    expect(screen.getByText("Welcome, Rahul")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Saved Appointments:/i)).toHaveTextContent(
        "Saved Appointments: 1 · Consultations: 2"
      );
    });
  });

  test("shows error and Retry button when summary API fails", async () => {
    appointmentService.getAppointments.mockRejectedValue(new Error("API offline"));

    const user = userEvent.setup();
    renderHome({
      isAuthenticated: true,
      user: { username: "Rahul", email: "rahul@medisync.com", role: "patient" },
    });

    await waitFor(() => {
      expect(screen.getByText(/Could not load live summary/i)).toBeInTheDocument();
    });

    appointmentService.getAppointments.mockResolvedValue([]);
    historyService.getHistory.mockResolvedValue([]);

    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText(/Saved Appointments:/i)).toBeInTheDocument();
    });
  });
});
