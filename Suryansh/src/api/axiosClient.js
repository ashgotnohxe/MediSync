import axios from "axios";

// Base Axios instance used by all API services.
// Reads the backend URL from Vite's environment variable (.env).
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
  // Free hosted APIs can take over a minute to wake after inactivity.
  timeout: import.meta.env.PROD ? 90000 : 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: runs before every API call.
// If the user has a saved login token, attach it in the Authorization header.
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("mp_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: runs after every API response or error.
// Cleans up expired sessions on 401 and converts errors into readable messages.
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const temporaryFailure =
      !error.response || [502, 503, 504].includes(error.response.status);

    // Retry reads while the hosted server wakes. Writes stay single-attempt.
    if (
      import.meta.env.PROD &&
      request?.method === "get" &&
      !axios.isCancel(error) &&
      temporaryFailure &&
      (request.retryCount || 0) < 2
    ) {
      request.retryCount = (request.retryCount || 0) + 1;
      await new Promise((resolve) => setTimeout(resolve, 30000));
      return axiosClient.request(request);
    }

    // If the token is invalid or expired (401 Unauthorized), clear saved auth data.
    if (error.response?.status === 401) {
      localStorage.removeItem("mp_token");
      localStorage.removeItem("mp_user");
    }

    // Build a clean, user-friendly error message for the UI.
    const rawData = error.response?.data;
    let message = "Network error, please try again";

    if (typeof rawData === "string" && rawData.trim()) {
      message = rawData;
    } else if (rawData && typeof rawData === "object") {
      message = rawData.message || rawData.error || message;
    } else if (error.response && error.message) {
      message = error.message;
    }

    throw new Error(message);
  }
);

export default axiosClient;
