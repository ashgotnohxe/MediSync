import axiosClient from "../api/axiosClient";

// Fetch available medicines from the pharmacy catalog.
export async function getMedicines(params = {}) {
  const response = await axiosClient.get("/medicines", { params });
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
