// Shared constants and pure helper utilities for the Doctor Portal modules.

export const DOCTOR_SPECIALTIES = [
  "All",
  "General Physician",
  "Cardiologist",
  "Pediatrician",
  "Dermatologist",
  "Orthopedic",
  "Gynecologist",
  "ENT Specialist",
  "Neurologist",
];

export const DOCTOR_PAGE_SIZE = 6;

export const TIME_SLOTS = [
  "9:00 AM",
  "9:30 AM",
  "10:00 AM",
  "11:00 AM",
  "12:30 PM",
  "2:00 PM",
  "3:30 PM",
  "5:00 PM",
];

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function buildDoctorQueryParams({
  page = 1,
  filter = "All",
  search = "",
  sortBy = "default",
  limit = DOCTOR_PAGE_SIZE,
}) {
  const params = { _page: page, _limit: limit };
  if (filter && filter !== "All") params.specialty = filter;
  if (search.trim()) params.q = search.trim();

  if (sortBy === "priceLow") {
    params._sort = "price";
    params._order = "asc";
  } else if (sortBy === "priceHigh") {
    params._sort = "price";
    params._order = "desc";
  } else if (sortBy === "rating") {
    params._sort = "rating";
    params._order = "desc";
  }

  return params;
}

export function normalizeName(value) {
  return (value || "").trim().toLowerCase();
}

export function readStoredUserRole() {
  try {
    const rawUser = localStorage.getItem("mp_user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.role) return parsed.role;
    }
  } catch {
    // Ignore malformed JSON
  }
  return localStorage.getItem("cb_role") || "";
}
