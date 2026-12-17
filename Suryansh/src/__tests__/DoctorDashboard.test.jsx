import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

import { DoctorDashboard } from "../components/DoctorApp";
import DoctorDirectoryPage from "../components/DoctorDirectoryPage";
import DoctorAppointmentsPage from "../components/DoctorAppointmentsPage";
import DoctorPatientsPage from "../components/DoctorPatientsPage";
import DoctorMedicinesPage from "../components/DoctorMedicinesPage";
import DoctorHistoryPage from "../components/DoctorHistoryPage";
import DoctorBedsPage from "../components/DoctorBedsPage";
import RegisterPatientPage from "../components/RegisterPatientPage";
import DoctorDetailsPage from "../components/DoctorDetailsPage";
import ErrorBoundary from "../components/common/ErrorBoundary";

import { AuthContext } from "../context/AuthContext";
import { getDoctors, getDoctorById } from "../services/doctorService";
import {
  getAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
} from "../services/appointmentService";
import { getPatients, createPatient } from "../services/patientService";
import {
  getMedicines,
  getOrders,
  createOrder,
  updateOrder,
} from "../services/medicineService";
import { getHistory, createHistory } from "../services/historyService";
import { getBeds, getHospitals, getEmergencies, updateBed } from "../services/hospitalService";

jest.mock("../hooks/useDebounce", () => ({
  useDebounce: (value) => value,
}));

jest.mock("../services/doctorService", () => ({
  getDoctors: jest.fn(),
  getDoctorById: jest.fn(),
}));

jest.mock("../services/appointmentService", () => ({
  getAppointments: jest.fn(),
  createAppointment: jest.fn(),
  updateAppointment: jest.fn(),
  deleteAppointment: jest.fn(),
}));

jest.mock("../services/patientService", () => ({
  getPatients: jest.fn(),
  getPatientById: jest.fn(),
  createPatient: jest.fn(),
  updatePatient: jest.fn(),
  deletePatient: jest.fn(),
}));

jest.mock("../services/medicineService", () => ({
  getMedicines: jest.fn(),
  createMedicine: jest.fn(),
  updateMedicine: jest.fn(),
  deleteMedicine: jest.fn(),
  getOrders: jest.fn(),
  createOrder: jest.fn(),
  updateOrder: jest.fn(),
  deleteOrder: jest.fn(),
}));

jest.mock("../services/historyService", () => ({
  getHistory: jest.fn(),
  createHistory: jest.fn(),
  deleteHistory: jest.fn(),
}));

jest.mock("../services/hospitalService", () => ({
  getHospitals: jest.fn(),
  getBeds: jest.fn(),
  updateBed: jest.fn(),
  getEmergencies: jest.fn(),
  createEmergency: jest.fn(),
  deleteEmergency: jest.fn(),
  updateHospital: jest.fn(),
}));

function renderDoctorView(ui, initialEntries = ["/doctor-portal"]) {
  return render(
    <AuthContext.Provider
      value={{
        user: { username: "Dr. Staff", role: "doctor" },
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
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("Doctor Dashboard & Portal Modules", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    getDoctors.mockResolvedValue([
      { id: 1, name: "Dr. Ananya Rao", specialty: "General Physician", experience: "8 yrs", rating: 4.8, price: 150 },
      { id: 2, name: "Dr. Vikram Sen", specialty: "Cardiologist", experience: "12 yrs", rating: 4.9, price: 200 },
    ]);
    getPatients.mockResolvedValue([
      { id: 1, name: "Rahul Verma", age: 29, bloodGroup: "B+", phone: "+91 9876543213" },
      { id: 2, name: "Sneha Kapoor", age: 31, bloodGroup: "AB+", phone: "+91 9876543214" },
    ]);
    getAppointments.mockResolvedValue([
      {
        id: 10,
        patient: "Rahul Verma",
        patientName: "Rahul Verma",
        doctor: "Dr. Ananya Rao",
        slot: "10:30 AM",
        time: "10:30 AM",
        status: "waiting",
        bookedAt: 1733740800000,
      },
    ]);
    getBeds.mockResolvedValue([
      { id: 1, name: "City Care Hospital", type: "24x7 Emergency", categories: ["Cardiac"], available: 14, total: 60 },
    ]);
    getHospitals.mockResolvedValue([
      { id: 1, name: "City Care Hospital", type: "24x7 Emergency", available: 14, total: 60 },
    ]);
    getEmergencies.mockResolvedValue([
      { id: 1, username: "Rahul Verma", emergencyType: "Ambulance Dispatch", details: "Urgent pickup", hospital: "City Care Hospital", status: "Dispatched", time: Date.now() },
    ]);
    getMedicines.mockResolvedValue([
      { id: 1, name: "Paracetamol 500mg", price: 25, category: "Fever", tags: ["fever", "pain"] },
    ]);
    getOrders.mockResolvedValue([
      {
        id: 1,
        username: "Rahul Verma",
        items: [{ id: 1, name: "Paracetamol 500mg", price: 25, qty: 2 }],
        total: 50,
        placedAt: Date.now(),
        status: "Confirmed",
      },
    ]);
    getHistory.mockResolvedValue([
      {
        id: 1,
        username: "Rahul Verma",
        type: "consult",
        doctor: "Dr. Ananya Rao",
        medicine: "Paracetamol 500mg",
        medicineDescription: "Take after meals",
        time: Date.now(),
      },
      {
        id: 2,
        username: "Sneha Kapoor",
        type: "sos",
        title: "Accident / SOS Report",
        subtitle: "Emergency alert sent",
        time: Date.now(),
      },
    ]);

    createAppointment.mockResolvedValue({ id: 99 });
    updateAppointment.mockResolvedValue({ id: 10, status: "done" });
    deleteAppointment.mockResolvedValue({});
    createPatient.mockResolvedValue({ id: 3, name: "Priya Sharma", age: 32, bloodGroup: "O+" });
    getDoctorById.mockResolvedValue({
      id: 1,
      name: "Dr. Ananya Rao",
      specialty: "General Physician",
      experience: "8 yrs",
      rating: 4.8,
      price: 150,
    });
    createOrder.mockResolvedValue({ id: 55 });
    updateOrder.mockResolvedValue({ id: 1, status: "Dispatched" });
    createHistory.mockResolvedValue({ id: 77 });
    updateBed.mockResolvedValue({ id: 1, available: 15, beds: 15 });
  });

  test("DoctorDashboard loads live API metrics, handles retry, and completes an appointment", async () => {
    getAppointments.mockRejectedValueOnce(new Error("API offline"));

    renderDoctorView(<DoctorDashboard doctorName="Dr. Staff" />);

    expect(await screen.findByText(/API offline/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Registered Patients")).toBeInTheDocument();
    expect(screen.getByText("14/60")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Complete Consult" }));
    await waitFor(() => {
      expect(updateAppointment).toHaveBeenCalledWith(10, { status: "done" });
    });
  });

  test("DoctorDirectoryPage filters by specialty, sorts, searches, and paginates", async () => {
    const page1 = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      name: `Dr. Specialist ${i + 1}`,
      specialty: "Cardiologist",
      experience: "10 yrs",
      rating: 4.8,
      price: 200,
    }));
    const page2 = [
      { id: 7, name: "Dr. Page Two", specialty: "Neurologist", experience: "12 yrs", rating: 4.9, price: 250 },
    ];

    getDoctors
      .mockResolvedValueOnce(page1)
      .mockResolvedValueOnce(page2)
      .mockResolvedValueOnce(page1);

    renderDoctorView(<DoctorDirectoryPage />);

    await screen.findByText("Dr. Specialist 1");
    fireEvent.click(screen.getByRole("button", { name: "Next →" }));

    await screen.findByText("Dr. Page Two");
    expect(getDoctors).toHaveBeenLastCalledWith(
      expect.objectContaining({ _page: 2, _limit: 6 })
    );

    fireEvent.click(screen.getByRole("button", { name: "Cardiologist" }));
    await waitFor(() => {
      expect(getDoctors).toHaveBeenLastCalledWith(
        expect.objectContaining({ specialty: "Cardiologist", _page: 1 })
      );
    });

    fireEvent.change(screen.getByLabelText("Sort doctors"), { target: { value: "rating" } });
    await waitFor(() => {
      expect(getDoctors).toHaveBeenLastCalledWith(
        expect.objectContaining({ _sort: "rating", _order: "desc", _page: 1 })
      );
    });
  });

  test("DoctorAppointmentsPage prevents duplicate bookings, cancels duplicates, and books new appointments", async () => {
    renderDoctorView(<DoctorAppointmentsPage doctorName="Dr. Ananya Rao" />);

    expect(
      await screen.findByText("Rahul Verma already has an appointment with Dr. Ananya Rao")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel Appointment" }));
    await waitFor(() => {
      expect(deleteAppointment).toHaveBeenCalledWith(10);
    });

    fireEvent.change(screen.getByLabelText("Select Patient"), {
      target: { value: "Sneha Kapoor" },
    });

    fireEvent.click(screen.getByRole("button", { name: "9:00 AM" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm Slot (9:00 AM) for Sneha Kapoor" })
    );

    await waitFor(() => {
      expect(createAppointment).toHaveBeenCalledWith(
        expect.objectContaining({
          patient: "Sneha Kapoor",
          doctor: "Dr. Ananya Rao",
          slot: "9:00 AM",
          status: "waiting",
        })
      );
    });
  });

  test("DoctorPatientsPage displays patients and opens clinical records modal to log consult", async () => {
    renderDoctorView(<DoctorPatientsPage />);

    await screen.findByText("Rahul Verma");
    fireEvent.click(screen.getAllByRole("button", { name: /View Records/i })[0]);

    await screen.findByText(/Appointments \(1\)/);
    fireEvent.click(screen.getByRole("button", { name: "+ Log Consult" }));

    fireEvent.change(screen.getByLabelText("Prescription / Diagnosis"), {
      target: { value: "Vitamin D3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save to Patient History" }));

    await waitFor(() => {
      expect(createHistory).toHaveBeenCalledWith(
        expect.objectContaining({
          username: "Rahul Verma",
          medicine: "Vitamin D3",
          type: "consult",
        })
      );
    });
  });

  test("DoctorMedicinesPage creates prescription orders and updates order status", async () => {
    renderDoctorView(<DoctorMedicinesPage />);

    await screen.findByText("Paracetamol 500mg");
    fireEvent.click(screen.getByRole("button", { name: "+ Prescribe to Cart" }));

    fireEvent.click(
      screen.getByRole("button", { name: /Create Order for Rahul Verma/i })
    );

    await waitFor(() => {
      expect(createOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          username: "Rahul Verma",
          total: 25,
          status: "Confirmed",
        })
      );
    });

    fireEvent.change(screen.getByLabelText("Order status for order 1"), {
      target: { value: "Dispatched" },
    });
    await waitFor(() => {
      expect(updateOrder).toHaveBeenCalledWith(1, { status: "Dispatched" });
    });
  });

  test("DoctorHistoryPage renders integrated history and saves new clinical record", async () => {
    renderDoctorView(<DoctorHistoryPage doctorName="Dr. Ananya Rao" />);

    await screen.findByText(/Rahul Verma · Consultation with Dr\. Ananya Rao/);
    expect(screen.getByText(/Sneha Kapoor · Accident \/ SOS Report/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "+ Log Clinical Record" }));
    fireEvent.change(screen.getByLabelText("Prescribed Medicine / Diagnosis"), {
      target: { value: "Azithromycin 500mg" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Record" }));

    await waitFor(() => {
      expect(createHistory).toHaveBeenCalledWith(
        expect.objectContaining({
          username: "Rahul Verma",
          medicine: "Azithromycin 500mg",
        })
      );
    });
  });

  test("DoctorBedsPage updates bed availability and displays SOS alerts", async () => {
    renderDoctorView(<DoctorBedsPage />);

    await screen.findByText("City Care Hospital");
    expect(screen.getByText(/Sneha Kapoor · Accident \/ SOS Report/)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Increase bed count for City Care Hospital" })
    );

    await waitFor(() => {
      expect(updateBed).toHaveBeenCalledWith(1, { available: 15, beds: 15 });
    });
  });

  test("RegisterPatientPage validates input and registers a new patient", async () => {
    renderDoctorView(<RegisterPatientPage />);

    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "A" } });
    fireEvent.click(screen.getByRole("button", { name: "Register Patient" }));
    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Priya Sharma" } });
    fireEvent.change(screen.getByLabelText("Age"), { target: { value: "32" } });
    fireEvent.change(screen.getByLabelText("Phone Number"), { target: { value: "+91 9876543210" } });
    fireEvent.click(screen.getByRole("button", { name: "Register Patient" }));

    await waitFor(() => {
      expect(createPatient).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Priya Sharma", age: 32, bloodGroup: "O+" })
      );
    });
    expect(await screen.findByRole("button", { name: /Book Appointment for Priya Sharma/i })).toBeInTheDocument();
  });

  test("DoctorDetailsPage fetches doctor details and supports retry on failure", async () => {
    getDoctorById.mockRejectedValueOnce(new Error("Doctor lookup failed"));

    renderDoctorView(
      <Routes>
        <Route path="/doctors/:id" element={<DoctorDetailsPage />} />
      </Routes>,
      ["/doctors/1"]
    );

    expect(await screen.findByText("Doctor lookup failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Dr. Ananya Rao")).toBeInTheDocument();
    expect(screen.getByText(/₹150/)).toBeInTheDocument();
  });

  test("ErrorBoundary catches render errors and recovers on Try Again", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    let shouldThrow = true;

    function MaybeCrash() {
      if (shouldThrow) throw new Error("Simulated crash");
      return <div>Recovered cleanly</div>;
    }

    render(
      <ErrorBoundary>
        <MaybeCrash />
      </ErrorBoundary>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Simulated crash");
    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    expect(screen.getByText("Recovered cleanly")).toBeInTheDocument();
    spy.mockRestore();
  });
});
