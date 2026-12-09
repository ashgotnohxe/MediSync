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
