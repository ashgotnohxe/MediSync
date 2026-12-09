import axiosClient from "../api/axiosClient";

// Fetch all appointments with optional query filters (e.g. { patient: username }).
export async function getAppointments(params = {}) {
  const response = await axiosClient.get("/appointments", { params });
  return response.data;
}

// Book a new appointment.
export async function createAppointment(data) {
  const response = await axiosClient.post("/appointments", data);
  return response.data;
}

// Update an existing appointment (e.g. reschedule or change status).
export async function updateAppointment(id, data) {
  const response = await axiosClient.patch(`/appointments/${id}`, data);
  return response.data;
}

// Cancel / delete an appointment by ID.
export async function deleteAppointment(id) {
  const response = await axiosClient.delete(`/appointments/${id}`);
  return response.data;
}
