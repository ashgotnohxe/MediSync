import axiosClient from "../api/axiosClient";

/**
 * Authenticate an existing user against the REST API (/login).
 * json-server-auth expects { email, password } and returns { accessToken, user }.
 */
export async function loginUser({ email, password }) {
  const response = await axiosClient.post("/login", { email, password });
  return response.data;
}

/**
 * Register a new user account via REST API (/register).
 * json-server-auth hashes the password on the server and returns { accessToken, user }.
 */
export async function registerUser({
  email,
  password,
  username,
  role = "patient",
  phone = "",
  age = "",
  bloodGroup = "O+",
}) {
  const payload = {
    email,
    password,
    username,
    name: username,
    role,
    phone,
    age,
    bloodGroup,
  };

  const response = await axiosClient.post("/register", payload);
  return response.data;
}

/**
 * Add newly registered patient to the /patients collection so doctors can view them.
 * Fails silently if already present or offline so signup flow is not blocked.
 */
export async function syncPatientProfile(patientData) {
  try {
    const response = await axiosClient.post("/patients", patientData);
    return response.data;
  } catch {
    return null;
  }
}
