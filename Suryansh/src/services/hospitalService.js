import axiosClient from "../api/axiosClient";

// Fetch connected hospitals and their bed information.
export async function getHospitals(params = {}) {
  const response = await axiosClient.get("/hospitals", { params });
  return response.data;
}

// Fetch live bed availability records.
export async function getBeds(params = {}) {
  const response = await axiosClient.get("/beds", { params });
  return response.data;
}

// Update bed availability for a specific hospital.
export async function updateBed(id, data) {
  const response = await axiosClient.patch(`/beds/${id}`, data);
  return response.data;
}

// Fetch emergency / SOS requests (optionally filtered by username).
export async function getEmergencies(params = {}) {
  const response = await axiosClient.get("/emergencies", { params });
  return response.data;
}

// Create a new emergency / SOS request.
export async function createEmergency(data) {
  const response = await axiosClient.post("/emergencies", data);
  return response.data;
}

// Delete an emergency / SOS record by ID.
export async function deleteEmergency(id) {
  const response = await axiosClient.delete(`/emergencies/${id}`);
  return response.data;
}

// Update a hospital record by ID.
export async function updateHospital(id, data) {
  const response = await axiosClient.patch(`/hospitals/${id}`, data);
  return response.data;
}
