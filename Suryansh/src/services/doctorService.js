import axiosClient from "../api/axiosClient";

// Fetch a list of doctors with optional query params
// (such as specialty, q for search, _page, _limit, _sort, _order).
export async function getDoctors(params = {}) {
  const response = await axiosClient.get("/doctors", { params });
  return response.data;
}

// Fetch a single doctor by numeric ID.
export async function getDoctorById(id) {
  const response = await axiosClient.get(`/doctors/${id}`);
  return response.data;
}

// Add a new doctor.
export async function createDoctor(data) {
  const response = await axiosClient.post("/doctors", data);
  return response.data;
}

// Update an existing doctor by ID.
export async function updateDoctor(id, data) {
  const response = await axiosClient.patch(`/doctors/${id}`, data);
  return response.data;
}

// Delete a doctor by ID.
export async function deleteDoctor(id) {
  const response = await axiosClient.delete(`/doctors/${id}`);
  return response.data;
}
