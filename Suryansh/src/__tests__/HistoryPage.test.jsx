import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HistoryPage from "../components/HistoryPage";
import { AuthContext } from "../context/AuthContext";
import * as historyService from "../services/historyService";
import * as appointmentService from "../services/appointmentService";
import * as medicineService from "../services/medicineService";
import * as hospitalService from "../services/hospitalService";

jest.mock("../services/historyService");
jest.mock("../services/appointmentService");
jest.mock("../services/medicineService");
jest.mock("../services/hospitalService");

function renderHistory(username = "Rahul Verma") {
  return render(
    <AuthContext.Provider
      value={{
        user: { username, role: "patient" },
        token: "tok",
        loading: false,
        error: "",
        isAuthenticated: true,
        login: jest.fn(),
        signup: jest.fn(),
        logout: jest.fn(),
        setError: jest.fn(),
      }}
    >
      <HistoryPage username={username} />
    </AuthContext.Provider>
  );
}

describe("HistoryPage component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hospitalService.getEmergencies.mockResolvedValue([]);
  });

  test("shows loading indicator and renders all 4 activity categories from API", async () => {
    appointmentService.getAppointments.mockResolvedValue([
      {
        id: 2,
        doctor: "Dr. Vikram Sen",
        slot: "10:30 AM",
        status: "waiting",
        bookedAt: 1733742600000,
      },
    ]);
    historyService.getHistory.mockResolvedValue([
      {
        id: 1,
        type: "consult",
        doctor: "Dr. Ananya Rao",
        medicine: "Paracetamol 500mg",
        duration: "05:12",
        status: "Completed",
        time: 1733740800000,
      },
    ]);
    hospitalService.getEmergencies.mockResolvedValue([
      {
        id: 4,
        emergencyType: "Ambulance Dispatch",
        details: "Sector 14 pickup",
        hospital: "City Care Hospital",
        status: "Dispatched",
        time: 1733743500000,
      },
    ]);
    medicineService.getOrders.mockResolvedValue([
      {
        id: 3,
        items: [{ id: 1, name: "Paracetamol 500mg", qty: 2 }],
        total: 50,
        status: "Confirmed",
        placedAt: 1733744400000,
      },
    ]);

    renderHistory();

    expect(screen.getByRole("status", { name: /loading history/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Appointment with Dr. Vikram Sen")).toBeInTheDocument();
    });
    expect(screen.getByText("Consultation with Dr. Ananya Rao")).toBeInTheDocument();
    expect(screen.getByText("Emergency: Ambulance Dispatch")).toBeInTheDocument();
    expect(screen.getByText(/Medicine Order · Paracetamol 500mg \(x2\)/)).toBeInTheDocument();
  });

  test("shows error UI with Retry button when all API requests fail", async () => {
    historyService.getHistory.mockRejectedValue(new Error("Server down"));
    appointmentService.getAppointments.mockRejectedValue(new Error("Server down"));
    medicineService.getOrders.mockRejectedValue(new Error("Server down"));
    hospitalService.getEmergencies.mockRejectedValue(new Error("Server down"));

    const user = userEvent.setup();
    renderHistory();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Server down");
    });

    historyService.getHistory.mockResolvedValue([]);
    appointmentService.getAppointments.mockResolvedValue([]);
    medicineService.getOrders.mockResolvedValue([]);
    hospitalService.getEmergencies.mockResolvedValue([]);

    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText("No history yet!")).toBeInTheDocument();
    });
  });

  test("filters by category tabs, search, status, and deletes a record", async () => {
    historyService.getHistory.mockResolvedValue([
      {
        id: 10,
        type: "consult",
        doctor: "Dr. Meera Iyer",
        medicine: "Cetirizine",
        duration: "04:00",
        status: "Completed",
        time: 1733740800000,
      },
    ]);
    historyService.deleteHistory.mockResolvedValue({});
    appointmentService.getAppointments.mockResolvedValue([
      {
        id: 20,
        doctor: "Dr. Farhan Ali",
        slot: "11:00 AM",
        status: "waiting",
        bookedAt: 1733742600000,
      },
    ]);
    hospitalService.getEmergencies.mockResolvedValue([
      {
        id: 30,
        emergencyType: "Cardiac Emergency",
        details: "Urgent",
        status: "Dispatched",
        time: 1733745000000,
      },
    ]);
    medicineService.getOrders.mockResolvedValue([]);

    const user = userEvent.setup();
    renderHistory();

    await waitFor(() => {
      expect(screen.getByText("Consultation with Dr. Meera Iyer")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("tab", { name: /^appointments$/i }));
    expect(screen.queryByText("Consultation with Dr. Meera Iyer")).not.toBeInTheDocument();
    expect(screen.getByText("Appointment with Dr. Farhan Ali")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /^emergency$/i }));
    expect(screen.getByText("Emergency: Cardiac Emergency")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /all activities/i }));
    await user.type(screen.getByLabelText(/search medical history/i), "Meera");
    expect(screen.getByText("Consultation with Dr. Meera Iyer")).toBeInTheDocument();
    expect(screen.queryByText("Appointment with Dr. Farhan Ali")).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(/search medical history/i));
    await user.click(screen.getByRole("button", { name: /delete consultation with dr. meera iyer/i }));

    expect(screen.getByText("Delete Medical Record")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    await waitFor(() => {
      expect(historyService.deleteHistory).toHaveBeenCalledWith(10);
      expect(screen.queryByText("Consultation with Dr. Meera Iyer")).not.toBeInTheDocument();
    });
  });
});
