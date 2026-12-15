import { useState, useMemo } from "react";
import { getBeds } from "../services/hospitalService";
import { createHistory } from "../services/historyService";
import { useFetch } from "../hooks/useFetch";
import "../App.css";


const CONTACTS = [
  { label: "Ambulance", number: "108", icon: "🚑" },
  { label: "Emergency Central", number: "112", icon: "🚨" },
  { label: "Police Assistance", number: "100", icon: "🚓" },
  { label: "Fire & Rescue", number: "101", icon: "🚒" },
  { label: "Women Helpline", number: "1091", icon: "📞" },
];

function InputField({ label, name, value, onChange, error, placeholder }) {
  return (
    <div className="emg3-field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={error ? "emg3-input emg3-input-error" : "emg3-input"}
      />
      {error && <p className="emg3-error-text">{error}</p>}
    </div>
  );
}

function readSavedContacts(storageKey) {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function getAvailableBeds(hospital) {
  return hospital.available !== undefined
    ? hospital.available
    : hospital.beds !== undefined
      ? hospital.beds
      : 0;
}

export default function EmergencyPage({ username }) {
  const storageKey = `emg_contacts_${username}`;

  const {
    data: hospitalsData,
    loading,
    error,
    refetch: loadBeds,
  } = useFetch(() => getBeds(), []);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("none");

  const [myContacts, setMyContacts] = useState(() => readSavedContacts(storageKey));
  const [form, setForm] = useState({ name: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ text: "", bad: false });
  const [loggingSos, setLoggingSos] = useState(false);
  const [sosError, setSosError] = useState("");
  const [sosLogged, setSosLogged] = useState(false);

  function showMessage(text, bad) {
    setMessage({ text, bad: !!bad });
    setTimeout(() => setMessage({ text: "", bad: false }), 2500);
  }

  async function logSosEvent() {
    if (loggingSos) return;
    setLoggingSos(true);
    setSosError("");
    setSosLogged(false);

    const payload = {
      username,
      type: "sos",
      title: "Accident / SOS Report",
      subtitle: "Emergency alert sent to nearby hospitals",
      date: new Date().toLocaleDateString(),
      time: Date.now(),
    };

    try {
      await createHistory(payload);
      setSosLogged(true);
      showMessage("SOS event saved to your history");
    } catch (err) {
      const msg = err?.message || "Could not save SOS event. Please try again.";
      setSosError(msg);
      showMessage(msg, true);
    } finally {
      setLoggingSos(false);
    }
  }

  const list = useMemo(() => {
    const hospitals = hospitalsData || [];
    const filtered = hospitals.filter((h) =>
      h.name.toLowerCase().includes(search.toLowerCase())
    );
    if (sort === "high") {
      return [...filtered].sort((a, b) => getAvailableBeds(b) - getAvailableBeds(a));
    }
    if (sort === "low") {
      return [...filtered].sort((a, b) => getAvailableBeds(a) - getAvailableBeds(b));
    }
    return filtered;
  }, [hospitalsData, search, sort]);

  function saveContacts(newList) {
    setMyContacts(newList);
    localStorage.setItem(storageKey, JSON.stringify(newList));
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }


  function validate() {
    const newErrors = {};
    if (form.name.trim().length < 3) {
      newErrors.name = "Name must be at least 3 letters";
    }
    if (!/^[6-9][0-9]{9}$/.test(form.phone)) {
      newErrors.phone = "Enter a valid 10-digit mobile number";
    } else if (myContacts.some((c) => c.phone === form.phone)) {
      newErrors.phone = "This number is already added";
    }
    return newErrors;
  }

  function addContact(e) {
    e.preventDefault(); 
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return; // error hai to ruk jao

    const newContact = { id: Date.now(), name: form.name.trim(), phone: form.phone };
    saveContacts([...myContacts, newContact]);
    setForm({ name: "", phone: "" });
    showMessage(newContact.name + " added");
  }

  function deleteContact(id) {
    saveContacts(myContacts.filter((c) => c.id !== id));
    showMessage("Contact removed", true);
  }

  return (
    <div className="emg-page">
      <div className="emg-header">
        <h2 className="emg-heading">Emergency & Live Hospital Beds</h2>
        <p className="emg-subheading">
          Emergency hotlines, real-time hospital bed status and your emergency contacts
        </p>
      </div>

      <div style={{ marginBottom: "28px" }}>
        <button
          type="button"
          className="emg-sos-btn"
          onClick={logSosEvent}
          disabled={loggingSos}
          style={loggingSos ? { opacity: 0.75, cursor: "wait" } : undefined}
        >
          <span className="emg-sos-icon">🆘</span>
          <span className="emg-sos-text">
            <span className="emg-sos-title">
              {loggingSos ? "Logging SOS Event..." : "Log SOS Emergency Event"}
            </span>
            <span className="emg-sos-desc">
              Records an SOS event in your MediSync history (for real emergencies, call 108 / 112 below)
            </span>
          </span>
        </button>

        {sosLogged && (
          <div className="emg-confirm-box" role="status">
            <span>✅</span>
            <span>SOS event logged to your MediSync medical history.</span>
          </div>
        )}

        {sosError && (
          <p className="emg3-error-text" style={{ marginTop: "10px" }}>
            {sosError}
          </p>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h3 className="emg-section-title" style={{ margin: 0 }}>
          🏥 Connected Hospital Bed Availability (Live)
        </h3>
        <button onClick={loadBeds} className="hist-refresh-btn">
          🔄 Refresh Beds
        </button>
      </div>

      <div className="emg3-controls">
        <input
          className="emg3-input emg3-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search hospital by name..."
        />
        <select className="emg3-select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="none">Sort: default</option>
          <option value="high">Most beds first</option>
          <option value="low">Least beds first</option>
        </select>
      </div>

      {loading && <p className="emg3-muted">Loading hospital bed status...</p>}

      {error !== "" && (
        <div>
          <p className="emg3-error-text">{error}</p>
          <button className="emg3-btn" onClick={loadBeds}>Retry</button>
        </div>
      )}

      {!loading && error === "" && list.length === 0 && (
        <p className="emg3-muted">No hospitals found.</p>
      )}

      {!loading && error === "" && (
        <div className="emg-hospitals-grid">
          {list.map((h) => {
            const available = getAvailableBeds(h);
            const total = h.total !== undefined ? h.total : h.totalBeds !== undefined ? h.totalBeds : 20;
            const pct = Math.round((available / total) * 100);
            const isLow = available <= 3;

            return (
              <div key={h.id || h.name} className="emg-hospital-card">
                <div className="emg-hospital-top">
                  <span className="emg-hospital-name">{h.name}</span>
                  {h.distance && <span className="emg-hospital-dist">{h.distance}</span>}
                </div>
                <div className="emg-beds-row">
                  <span style={{ fontSize: "13px", color: "#64748b" }}>Emergency Beds Available</span>
                  <span className={`emg-beds-count ${isLow ? "low" : "ok"}`}>
                    {available} / {total} free
                  </span>
                </div>
                <div className="emg-bar-track">
                  <div
                    className={`emg-bar-fill ${isLow ? "low" : "ok"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

    
      <h3 className="emg-section-title" style={{ marginTop: "36px" }}>
        👨‍👩‍👧 My Emergency Contacts
      </h3>

      <div className="emg3-two">
        {/* Form */}
        <div className="emg3-card">
          <h4>Add a contact</h4>
          <form className="emg3-form" onSubmit={addContact} noValidate>
            <InputField
              label="Full name"
              name="name"
              value={form.name}
              onChange={handleChange}
              error={errors.name}
              placeholder="e.g. Rahul Sharma"
            />
            <InputField
              label="Mobile number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
              placeholder="9876543210"
            />
            <button type="submit" className="emg3-btn">Save Contact</button>
          </form>
        </div>

    
        <div className="emg3-card">
          <h4>Saved contacts ({myContacts.length})</h4>
          {myContacts.length === 0 && <p className="emg3-muted">No contacts added yet.</p>}
          {myContacts.map((c) => (
            <div key={c.id} className="emg3-row">
              <div>
                <strong>{c.name}</strong>
                <small>{c.phone}</small>
              </div>
              <button className="emg3-btn emg3-btn-red" onClick={() => deleteContact(c.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>


      <h3 className="emg-section-title" style={{ marginTop: "36px" }}>
        📞 Emergency Hotlines & Rescue Numbers
      </h3>
      <div className="emg-contacts-grid">
        {CONTACTS.map((c) => (
          <a key={c.label} href={`tel:${c.number}`} className="emg-contact-card">
            <span className="emg-contact-icon">{c.icon}</span>
            <span className="emg-contact-label">{c.label}</span>
            <span className="emg-contact-number">{c.number}</span>
          </a>
        ))}
      </div>

      {message.text !== "" && (
        <div className={message.bad ? "emg3-toast bad" : "emg3-toast"}>{message.text}</div>
      )}
    </div>
  );
}