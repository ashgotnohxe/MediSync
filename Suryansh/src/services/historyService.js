import axiosClient from "../api/axiosClient";

// Fetch medical history entries for a given patient username.
export async function getHistory(userName) {
  const params = userName ? { username: userName } : {};
  const response = await axiosClient.get("/history", { params });
  return response.data;
}

// Save a new history item (e.g. consultation or SOS log).
export async function createHistory(data) {
  const response = await axiosClient.post("/history", data);
  return response.data;
}

// Delete a history record by ID.
export async function deleteHistory(id) {
  const response = await axiosClient.delete(`/history/${id}`);
  return response.data;
}
