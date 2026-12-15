import axiosClient from "../api/axiosClient";

// Fetch available medicines from the pharmacy catalog.
export async function getMedicines(params = {}) {
  const response = await axiosClient.get("/medicines", { params });
  return response.data;
}

// Add a new medicine to the pharmacy catalog.
export async function createMedicine(data) {
  const response = await axiosClient.post("/medicines", data);
  return response.data;
}

// Update an existing medicine by ID.
export async function updateMedicine(id, data) {
  const response = await axiosClient.patch(`/medicines/${id}`, data);
  return response.data;
}

// Delete a medicine by ID.
export async function deleteMedicine(id) {
  const response = await axiosClient.delete(`/medicines/${id}`);
  return response.data;
}

// Fetch medicine orders (optionally filtered by username).
export async function getOrders(params = {}) {
  const response = await axiosClient.get("/orders", { params });
  return response.data;
}

// Place a new medicine order.
export async function createOrder(data) {
  const response = await axiosClient.post("/orders", data);
  return response.data;
}

// Update an existing medicine order by ID.
export async function updateOrder(id, data) {
  const response = await axiosClient.patch(`/orders/${id}`, data);
  return response.data;
}

// Delete / cancel a medicine order by ID.
export async function deleteOrder(id) {
  const response = await axiosClient.delete(`/orders/${id}`);
  return response.data;
}
