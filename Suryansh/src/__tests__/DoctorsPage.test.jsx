import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DoctorsPage from "../components/DoctorsPage";
import { AuthContext } from "../context/AuthContext";
import * as doctorService from "../services/doctorService";

jest.mock("../services/doctorService");
jest.mock("../services/historyService");
jest.mock("../services/medicineService");

function renderDoctors() {
  return render(
    <AuthContext.Provider
      value={{
        user: { username: "Rahul Verma", role: "patient" },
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
      <DoctorsPage username="Rahul Verma" />
    </AuthContext.Provider>
  );
}

describe("DoctorsPage component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("fetches and displays doctors from API", async () => {
    doctorService.getDoctors.mockResolvedValue([
      {
        id: 1,
        name: "Dr. Ananya Rao",
        specialty: "General Physician",
        experience: "8 yrs",
        rating: 4.8,
        price: 150,
      },
      {
        id: 2,
        name: "Dr. Vikram Sen",
        specialty: "Cardiologist",
        experience: "12 yrs",
        rating: 4.9,
        price: 200,
      },
    ]);

    renderDoctors();

    expect(screen.getByText(/loading doctors/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Dr. Ananya Rao")).toBeInTheDocument();
      expect(screen.getByText("Dr. Vikram Sen")).toBeInTheDocument();
    });

    expect(doctorService.getDoctors).toHaveBeenCalledWith({
      _page: 1,
      _limit: 6,
    });
  });

  test("shows error message and Retry button when API fails", async () => {
    doctorService.getDoctors.mockRejectedValue(new Error("Network error"));

    const user = userEvent.setup();
    renderDoctors();

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });

    doctorService.getDoctors.mockResolvedValue([
      {
        id: 1,
        name: "Dr. Ananya Rao",
        specialty: "General Physician",
        experience: "8 yrs",
        rating: 4.8,
        price: 150,
      },
    ]);

    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText("Dr. Ananya Rao")).toBeInTheDocument();
    });
  });

  test("searches by doctor name and filters by specialization", async () => {
    doctorService.getDoctors.mockResolvedValue([]);

    const user = userEvent.setup();
    renderDoctors();

    await waitFor(() => {
      expect(doctorService.getDoctors).toHaveBeenCalled();
    });

    await user.click(screen.getByRole("button", { name: "Cardiologist" }));

    await waitFor(() => {
      expect(doctorService.getDoctors).toHaveBeenLastCalledWith({
        _page: 1,
        _limit: 6,
        specialty: "Cardiologist",
      });
    });

    await user.type(screen.getByPlaceholderText(/search doctor/i), "Vikram");

    await waitFor(() => {
      expect(doctorService.getDoctors).toHaveBeenLastCalledWith({
        _page: 1,
        _limit: 6,
        specialty: "Cardiologist",
        name_like: "Vikram",
      });
    });
  });

  test("opens and closes doctor profile modal and paginates results", async () => {
    const sixDoctors = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      name: `Dr. Test ${i + 1}`,
      specialty: "General Physician",
      experience: "5 yrs",
      rating: 4.5,
      price: 150,
    }));
    doctorService.getDoctors.mockResolvedValue(sixDoctors);

    const user = userEvent.setup();
    renderDoctors();

    await waitFor(() => {
      expect(screen.getByText("Dr. Test 1")).toBeInTheDocument();
    });

    // Open profile modal and close it
    const profileButtons = screen.getAllByRole("button", { name: /profile/i });
    await user.click(profileButtons[0]);
    expect(screen.getByText(/Consultation Days:/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^close$/i }));
    expect(screen.queryByText(/Consultation Days:/i)).not.toBeInTheDocument();

    // Go to Page 2
    await user.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(doctorService.getDoctors).toHaveBeenLastCalledWith({
        _page: 2,
        _limit: 6,
      });
    });
  });

  test("shows empty message when no doctors match", async () => {
    doctorService.getDoctors.mockResolvedValue([]);
    renderDoctors();

    await waitFor(() => {
      expect(screen.getByText(/No doctors found/i)).toBeInTheDocument();
    });
  });
});
