import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Input from "./common/Input";
import Button from "./common/Button";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(\+91\s?)?[6-9]\d{9}$/;

function getPasswordStrength(password) {
  if (!password) return { label: "", level: 0 };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: "Weak", level: 1 };
  if (score <= 2) return { label: "Medium", level: 2 };
  return { label: "Strong", level: 3 };
}

export default function Auth({ onLogin, onBack }) {
  const { login, signup, loading } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("patient");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [serverError, setServerError] = useState("");
  const [errors, setErrors] = useState({});

  const emailInputRef = useRef(null);

  // Focus the email field automatically on mount and tab switch
  useEffect(() => {
    emailInputRef.current?.focus();
  }, [mode]);

  const passwordStrength = useMemo(
    () => getPasswordStrength(password),
    [password]
  );

  const validate = useCallback(() => {
    const nextErrors = {};
    const cleanEmail = email.trim();
    const cleanUsername = username.trim();

    if (!cleanEmail) {
      nextErrors.email = "Email is required";
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      nextErrors.email = "Enter a valid email address";
    }

    if (mode === "signup") {
      if (!cleanUsername) {
        nextErrors.username = "Username is required";
      } else if (cleanUsername.length < 3) {
        nextErrors.username = "Username must be at least 3 characters";
      }
    }

    if (!password.trim()) {
      nextErrors.password = "Password is required";
    } else if (mode === "signup" && password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters";
    }

    if (mode === "signup" && role === "patient") {
      if (!age.trim()) {
        nextErrors.age = "Age is required";
      } else if (Number(age) < 1 || Number(age) > 120) {
        nextErrors.age = "Age must be between 1 and 120";
      }

      if (!phone.trim()) {
        nextErrors.phone = "Phone number is required";
      } else if (!PHONE_REGEX.test(phone.trim())) {
        nextErrors.phone = "Enter a valid 10 digit Indian number";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [email, username, password, age, phone, mode, role]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setServerError("");

      if (!validate()) return;

      const result =
        mode === "signup"
          ? await signup({
              email: email.trim(),
              username: username.trim(),
              password,
              role,
              phone: phone.trim(),
              age: age.trim(),
              bloodGroup,
            })
          : await login({
              email: email.trim(),
              password,
              expectedRole: role,
            });

      if (!result.success) {
        setServerError(result.error || "Authentication failed");
        return;
      }

      if (onLogin) {
        onLogin(result.user.username, result.user.role);
      } else {
        navigate(result.user.role === "doctor" ? "/doctor-portal" : "/history");
      }
    },
    [validate, mode, signup, login, email, username, password, role, phone, age, bloodGroup, onLogin, navigate]
  );

  const switchMode = useCallback((nextMode) => {
    setMode(nextMode);
    setErrors({});
    setServerError("");
  }, []);

  const handleBack = useCallback(() => {
    if (onBack) onBack();
    else navigate("/");
  }, [onBack, navigate]);

  return (
    <div className="auth-page">
      <header className="home-nav">
        <div
          className="home-logo"
          onClick={handleBack}
          style={{ cursor: "pointer" }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && handleBack()}
        >
          <div className="home-logo-icon">+</div>
          <span className="home-logo-text">MediSync</span>
        </div>
        <button type="button" className="auth-back-btn" style={{ width: "auto", marginTop: 0 }} onClick={handleBack}>
          ← Back to Home
        </button>
      </header>

      <main className="auth-wrap">
        <section className="auth-box" aria-label="Authentication Form">
          <h2 className="auth-title">Welcome to MediSync</h2>
          <p className="auth-subtitle">Healthcare & Hospital Management Portal</p>

          <div className="auth-tabs" role="tablist" aria-label="Auth Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "auth-tab auth-tab-active" : "auth-tab"}
              onClick={() => switchMode("login")}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={mode === "signup" ? "auth-tab auth-tab-active" : "auth-tab"}
              onClick={() => switchMode("signup")}
            >
              Sign Up
            </button>
          </div>

          <div className="auth-role-row" role="group" aria-label="Select Role">
            <button
              type="button"
              className={role === "patient" ? "auth-role-btn auth-role-btn-active" : "auth-role-btn"}
              onClick={() => setRole("patient")}
            >
              👤 Patient
            </button>
            <button
              type="button"
              className={role === "doctor" ? "auth-role-btn auth-role-btn-active" : "auth-role-btn"}
              onClick={() => setRole("doctor")}
            >
              🩺 Doctor / Staff
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <Input
              label="Email Address"
              name="email"
              type="email"
              inputRef={emailInputRef}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. rahul@medisync.com"
              error={errors.email}
              required
            />

            {mode === "signup" && (
              <Input
                label="Username / Full Name"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. Rahul Verma"
                error={errors.username}
                required
              />
            )}

            <Input
              label="Password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              error={errors.password}
              required
            />

            {mode === "signup" && password.length > 0 && (
              <div
                className={`password-strength-badge strength-${passwordStrength.level}`}
                data-testid="password-strength"
              >
                Password strength: <strong>{passwordStrength.label}</strong>
              </div>
            )}

            <label className="auth-show-pw">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />{" "}
              Show password
            </label>

            {mode === "signup" && role === "patient" && (
              <>
                <div className="auth-split-row">
                  <div style={{ flex: 1 }}>
                    <Input
                      label="Age"
                      name="age"
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="28"
                      error={errors.age}
                      required
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label htmlFor="bloodGroup" className="reusable-input-label">
                      Blood Group
                    </label>
                    <select
                      id="bloodGroup"
                      name="bloodGroup"
                      className="reusable-input-field"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                    >
                      {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Input
                  label="Phone Number"
                  name="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  error={errors.phone}
                  required
                />
              </>
            )}

            {serverError && (
              <p className="appt-error" role="alert" style={{ marginTop: "12px" }}>
                {serverError}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="auth-submit-btn"
            >
              {loading
                ? "Please wait..."
                : mode === "signup"
                ? `Create ${role === "doctor" ? "Doctor" : "Patient"} Account`
                : "Login to Portal"}
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
