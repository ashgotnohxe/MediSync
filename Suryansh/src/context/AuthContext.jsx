/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { loginUser, registerUser, syncPatientProfile } from "../services/authService";

export const AuthContext = createContext(null);

const TOKEN_KEY = "mp_token";
const USER_KEY = "mp_user";

/**
 * Remove sensitive fields like password before saving user data to localStorage.
 */
function sanitizeUser(rawUser) {
  if (!rawUser || typeof rawUser !== "object") return null;
  const { password: _removed, ...safeUser } = rawUser;
  return {
    ...safeUser,
    username: safeUser.username || safeUser.name || safeUser.email || "User",
    role: safeUser.role === "doctor" ? "doctor" : "patient",
  };
}

/**
 * Decode JWT payload and verify if token is expired.
 * Returns false for non-JWT mock tokens without an exp claim.
 */
export function isTokenExpired(token) {
  if (!token || typeof token !== "string") return true;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (typeof payload.exp === "number") {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return false;
  }
}

function readStoredAuth() {
  try {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedUser = localStorage.getItem(USER_KEY);
    if (!storedToken || !storedUser || isTokenExpired(storedToken)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return { token: null, user: null };
    }
    return {
      token: storedToken,
      user: sanitizeUser(JSON.parse(storedUser)),
    };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const initial = readStoredAuth();
  const [token, setToken] = useState(initial.token);
  const [user, setUser] = useState(initial.user);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const persistSession = useCallback((accessToken, rawUser) => {
    const safeUser = sanitizeUser(rawUser);
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(safeUser));
    // Clean up any legacy plain-text keys if present
    localStorage.removeItem("cb_users");
    localStorage.removeItem("cb_session");
    localStorage.removeItem("cb_role");
    setToken(accessToken);
    setUser(safeUser);
    return safeUser;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem("cb_session");
    localStorage.removeItem("cb_role");
    setToken(null);
    setUser(null);
    setError("");
  }, []);

  // Automatically clear session if token expires while app is open
  useEffect(() => {
    if (!token) return undefined;
    const interval = setInterval(() => {
      if (isTokenExpired(token)) {
        logout();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [token, logout]);

  const login = useCallback(
    async ({ email, password, expectedRole }) => {
      setLoading(true);
      setError("");
      try {
        const data = await loginUser({ email, password });
        const accessToken = data?.accessToken || data?.token;
        const loggedUser = sanitizeUser(data?.user);

        if (!accessToken || !loggedUser) {
          throw new Error("Invalid response from authentication server");
        }

        if (expectedRole && loggedUser.role !== expectedRole) {
          const roleLabel = loggedUser.role === "doctor" ? "Doctor" : "Patient";
          throw new Error(
            `This account is registered as ${roleLabel}. Select the correct role tab.`
          );
        }

        const safeUser = persistSession(accessToken, loggedUser);
        return { success: true, user: safeUser };
      } catch (err) {
        const msg = err?.message || "Login failed. Please check your credentials.";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  const signup = useCallback(
    async (formData) => {
      setLoading(true);
      setError("");
      try {
        const data = await registerUser(formData);
        const accessToken = data?.accessToken || data?.token;
        const createdUser = sanitizeUser(
          data?.user || {
            username: formData.username,
            email: formData.email,
            role: formData.role,
            phone: formData.phone,
            age: formData.age,
            bloodGroup: formData.bloodGroup,
          }
        );

        if (!accessToken) {
          throw new Error("Registration succeeded without an access token");
        }

        const safeUser = persistSession(accessToken, createdUser);

        if (safeUser.role === "patient") {
          await syncPatientProfile({
            name: safeUser.username,
            age: Number(formData.age) || 28,
            bloodGroup: formData.bloodGroup || "O+",
            phone: formData.phone || "+91 9876543210",
          });
        }

        return { success: true, user: safeUser };
      } catch (err) {
        const msg = err?.message || "Signup failed. Please try again.";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  const isAuthenticated = Boolean(token && user && !isTokenExpired(token));

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      error,
      isAuthenticated,
      login,
      signup,
      logout,
      setError,
    }),
    [user, token, loading, error, isAuthenticated, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}

export default AuthContext;
