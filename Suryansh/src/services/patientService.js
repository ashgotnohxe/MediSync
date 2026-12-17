import axiosClient from "../api/axiosClient";

// Fetch patients with optional query filters (e.g., q, bloodGroup, _page, _limit, _sort, _order).
export async function getPatients(params = {}) {
  const response = await axiosClient.get("/patients", { params });
  return response.data;
}

// Fetch a single patient record by ID.
export async function getPatientById(id) {
  const response = await axiosClient.get(`/patients/${id}`);
  return response.data;
}

// Register a new patient record.
export async function createPatient(data) {
  const response = await axiosClient.post("/patients", data);
  return response.data;
}

// Update an existing patient record by ID.
export async function updatePatient(id, data) {
  const response = await axiosClient.patch(`/patients/${id}`, data);
  return response.data;
}

// Delete a patient record by ID.
export async function deletePatient(id) {
  const response = await axiosClient.delete(`/patients/${id}`);
  return response.data;
}
