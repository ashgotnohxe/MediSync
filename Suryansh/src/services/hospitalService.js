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
