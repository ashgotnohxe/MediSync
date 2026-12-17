import { useState, useEffect } from "react";
import PaymentModal from "./PaymentModal";
import { useAuth } from "../context/AuthContext";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import { getDoctors } from "../services/doctorService";
import { createHistory } from "../services/historyService";
import { createOrder } from "../services/medicineService";

const specialties = [
  "General Physician",
  "Cardiologist",
  "Pediatrician",
  "Dermatologist",
  "Orthopedic",
  "Gynecologist",
  "ENT Specialist",
  "Neurologist",
];

// Number of doctor cards shown per page (used with json-server _page & _limit)
const PAGE_SIZE = 6;

// Extra profile modal details generated from the doctor's numeric ID
function getProfileDetails(doctor) {
  const index = Number(doctor.id) - 1;
  const days = ["Monday - Saturday", "Monday - Friday", "Tuesday - Sunday"];
  const timings = ["09:00 AM - 05:00 PM", "10:00 AM - 06:00 PM", "08:00 AM - 02:00 PM"];
  const wings = ["A", "B", "C"];
  return {
    days: days[index % days.length],
    timing: timings[index % timings.length],
    branch: "MediSync Central Healthcare, Wing " + wings[index % wings.length],
  };
}

const medicineByCategory = {
  fever: {
    name: "Paracetamol 500mg",
    description: "Reduces fever and body pain. Take one tablet twice a day after food.",
    price: 40,
  },
  cold: {
    name: "Cetirizine 10mg",
    description: "Relieves runny nose and sneezing. Take one tablet at night.",
    price: 35,
  },
  cough: {
    name: "Cough Syrup",
    description: "Soothes the throat and reduces cough. Take 10ml three times a day.",
    price: 65,
  },
  cancer: {
    name: "Specialist visit required",
    description: "Please visit an oncologist in-person for clinical evaluation.",
    price: 0,
  },
  general: {
    name: "Multivitamin Tablets",
    description: "Supports general recovery and immunity. Take one tablet daily.",
    price: 90,
  },
};

function getDoctorReply(userText, replyNumber) {
  const text = userText.toLowerCase();
  let category = "general";
  let replies = [
    "I understand your concern. Please tell me more about how long you've felt this.",
    "Okay, have you taken any medication so far?",
    "Understood. Take adequate rest and drink plenty of warm fluids.",
  ];

  if (text.includes("fever") || text.includes("temperature") || text.includes("hot")) {
    category = "fever";
    replies = [
      "How many days have you had the fever? Is it accompanied by chills?",
      "Take Paracetamol 500mg twice daily after meals.",
      "Stay well hydrated and monitor your temperature regularly.",
    ];
  } else if (text.includes("cold") || text.includes("sneeze") || text.includes("runny")) {
    category = "cold";
    replies = [
      "Is your nose blocked or runny? Any sore throat?",
      "Try warm steam inhalation twice daily for relief.",
      "Take Cetirizine 10mg before bed if sneezing persists.",
    ];
  } else if (text.includes("cough") || text.includes("throat")) {
    category = "cough";
    replies = [
      "Is it a dry cough or with mucus?",
      "Take 10ml cough syrup three times a day after meals.",
      "Gargle with warm salt water twice daily.",
    ];
  } else if (text.includes("cancer") || text.includes("tumor") || text.includes("lump")) {
    category = "cancer";
    replies = [
      "This requires comprehensive diagnostic tests. Please visit an oncology specialist.",
      "We recommend booking an urgent in-person hospital consult.",
      "I'm noting this in your medical report.",
    ];
  }

  const reply = replyNumber < replies.length ? replies[replyNumber] : replies[replies.length - 1];
  return { reply, category };
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return m + ":" + s;
}

export default function DoctorsPage({ username }) {
  const { user } = useAuth();
  const activeUsername = username || user?.username || "guest";

  const [filter, setFilter] = useState("All");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [step, setStep] = useState(""); // pay, connecting, call, prescription, medpay, delivered
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [replyNumber, setReplyNumber] = useState(0);
  const [category, setCategory] = useState("general");
  const [callSeconds, setCallSeconds] = useState(0);
  const [profileDoctor, setProfileDoctor] = useState(null); // Profile modal

  // Search, sort, and pagination states
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  // Fetch doctors from JSON Server API using reusable useFetch hook
  const {
    data: doctorsData,
    loading,
    error: loadError,
    refetch,
  } = useFetch(() => {
    const params = {
      _page: page,
      _limit: PAGE_SIZE,
    };

    if (filter !== "All") {
      params.specialty = filter;
    }
    if (debouncedSearch.trim()) {
      params.name_like = debouncedSearch.trim();
    }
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

    return getDoctors(params);
  }, [page, filter, debouncedSearch, sortBy]);

  const doctors = Array.isArray(doctorsData) ? doctorsData : [];

  // Close profile modal when pressing Escape
  useEffect(() => {
    if (!profileDoctor) return;
    function onKeyDown(e) {
      if (e.key === "Escape") setProfileDoctor(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [profileDoctor]);

  useEffect(() => {
    if (step !== "call") return;
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  function handleSortChange(e) {
    setSortBy(e.target.value);
    setPage(1);
  }

  function handleFilterChange(specialty) {
    setFilter(specialty);
    setPage(1);
  }

  function consultFromProfile(doctor) {
    setProfileDoctor(null);
    openCall(doctor);
  }

  function openCall(doctor) {
    setSelectedDoctor(doctor);
    setStep("pay");
  }

  function onConsultPaySuccess() {
    setStep("connecting");
    setTimeout(() => {
      setCallSeconds(0);
      setStep("call");
      setMessages([
        { from: "doctor", text: `Hello! I am ${selectedDoctor.name}. What symptoms are you experiencing today?` },
      ]);
    }, 1500);
  }

  function sendMessage() {
    if (!input.trim()) return;

    const newMessages = [...messages, { from: "me", text: input }];
    setMessages(newMessages);

    const result = getDoctorReply(input, replyNumber);
    setReplyNumber(replyNumber + 1);
    setCategory(result.category);
    setInput("");

    setTimeout(() => {
      setMessages([...newMessages, { from: "doctor", text: result.reply }]);
    }, 600);
  }

  function endCall() {
    setStep("prescription");
  }

  async function saveConsult(medicineOrdered) {
    const prescribed = medicineByCategory[category];
    const now = Date.now();
    const entry = {
      username: activeUsername,
      type: "consult",
      date: new Date(now).toLocaleDateString(),
      doctor: selectedDoctor.name,
      duration: formatTime(callSeconds),
      medicine: prescribed.name,
      medicineDescription: prescribed.description,
      medicineOrdered: medicineOrdered,
      status: "Completed",
      time: now,
    };

    try {
      await createHistory(entry);
      if (medicineOrdered && prescribed.price > 0) {
        await createOrder({
          username: activeUsername,
          items: [
            {
              id: now,
              name: prescribed.name,
              price: prescribed.price,
              qty: 1,
            },
          ],
          total: prescribed.price,
          placedAt: now,
          status: "Confirmed",
        });
      }
    } catch (err) {
      console.error("Failed to save consultation to API:", err);
    }
  }

  async function onMedicinePaySuccess() {
    await saveConsult(true);
    setStep("delivered");
  }

  async function skipMedicine() {
    await saveConsult(false);
    closeCall();
  }

  function closeCall() {
    setStep("");
    setSelectedDoctor(null);
    setMessages([]);
    setReplyNumber(0);
    setCategory("general");
    setCallSeconds(0);
  }

  if (step === "pay") {
    return (
      <PaymentModal
        title={"Consultation Fee — " + selectedDoctor.name}
        amount={selectedDoctor.price}
        onClose={closeCall}
        onSuccess={onConsultPaySuccess}
      />
    );
  }

  if (step === "connecting") {
    return (
      <div className="modal-overlay">
        <div className="modal-box" style={{ textAlign: "center", padding: "32px" }}>
          <div className="call-avatar" style={{ fontSize: "36px", marginBottom: "16px" }}>🧑‍⚕️</div>
          <h3 className="modal-title">Connecting to {selectedDoctor.name}...</h3>
          <p style={{ color: "#64748b", marginTop: "8px" }}>Securing encrypted consultation line</p>
        </div>
      </div>
    );
  }

  if (step === "call") {
    return (
      <div className="call-screen">
        <div className="call-header">
          <div className="call-doc-info">
            <div className="call-avatar-sm">🩺</div>
            <div>
              <div className="call-doc-name">{selectedDoctor.name}</div>
              <div className="call-doc-spec">{selectedDoctor.specialty} · Live</div>
            </div>
          </div>
          <div className="call-timer-box">
            <span className="call-dot" />
            <span className="call-timer">{formatTime(callSeconds)}</span>
          </div>
          <button className="call-end-btn" onClick={endCall}>
            End Consult
          </button>
        </div>

        <div className="call-messages">
          {messages.map((m, i) => (
            <div key={i} className={`call-bubble ${m.from === "doctor" ? "call-bubble-doc" : "call-bubble-me"}`}>
              {m.text}
            </div>
          ))}
        </div>

        <div className="call-input-row">
          <input
            className="call-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type your symptoms or questions..."
            autoFocus
          />
          <button className="call-send-btn" onClick={sendMessage}>
            Send
          </button>
        </div>
      </div>
    );
  }

  if (step === "prescription") {
    const med = medicineByCategory[category];
    return (
      <div className="modal-overlay">
        <div className="modal-box" style={{ maxWidth: "480px" }}>
          <h3 className="modal-title">Prescription Summary</h3>
          <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "16px" }}>
            Consultation with {selectedDoctor.name} ({formatTime(callSeconds)})
          </p>
          <div className="presc-card">
            <h4 style={{ fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>{med.name}</h4>
            <p style={{ fontSize: "13px", color: "#475569", marginBottom: "8px" }}>{med.description}</p>
            {med.price > 0 && (
              <p style={{ fontWeight: 700, color: "#0284c7" }}>Price: ₹{med.price}</p>
            )}
          </div>

          <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
            {med.price > 0 && (
              <button
                className="modal-pay-btn"
                style={{ flex: 1 }}
                onClick={() => setStep("medpay")}
              >
                Order Medicine (₹{med.price})
              </button>
            )}
            <button
              className="modal-cancel-btn"
              style={{ flex: 1 }}
              onClick={skipMedicine}
            >
              Done / Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === "medpay") {
    const med = medicineByCategory[category];
    return (
      <PaymentModal
        title={"Order Prescription — " + med.name}
        amount={med.price}
        onClose={() => setStep("prescription")}
        onSuccess={onMedicinePaySuccess}
      />
    );
  }

  if (step === "delivered") {
    return (
      <div className="modal-overlay">
        <div className="modal-box" style={{ textAlign: "center", padding: "32px" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>🚚</div>
          <h3 className="modal-title">Order Dispatched!</h3>
          <p style={{ color: "#64748b", margin: "12px 0 20px 0" }}>
            Your prescribed medicines have been ordered and will arrive within 5 minutes.
          </p>
          <button className="modal-pay-btn" onClick={closeCall}>
            Back to Doctors
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="doc-page">
      <div className="doc-header">
        <h2 className="doc-title">Find a Doctor & Consult Online</h2>
        <p className="doc-subtitle">Talk to top specialists via real-time encrypted consultation</p>
      </div>

      {/* Search + Sort */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap" }}>
        <input
          className="auth-input"
          style={{ flex: 1, minWidth: "200px", marginBottom: 0 }}
          placeholder="🔍 Search doctor or specialty..."
          value={search}
          onChange={handleSearchChange}
        />
        <select
          className="auth-input"
          style={{ width: "200px", marginBottom: 0 }}
          value={sortBy}
          onChange={handleSortChange}
        >
          <option value="default">Sort: Default</option>
          <option value="priceLow">Price: Low to High</option>
          <option value="priceHigh">Price: High to Low</option>
          <option value="rating">Rating: Best First</option>
        </select>
      </div>

      {/* Filter pills (tabs) */}
      <div className="doc-filters">
        <button
          className={`doc-filter-pill ${filter === "All" ? "active" : ""}`}
          onClick={() => handleFilterChange("All")}
        >
          All
        </button>
        {specialties.map((s) => (
          <button
            key={s}
            className={`doc-filter-pill ${filter === s ? "active" : ""}`}
            onClick={() => handleFilterChange(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Loading skeleton UI */}
      {loading && (
        <div>
          <p className="doc-loading" style={{ padding: "12px 0 20px" }}>⏳ Loading doctors...</p>
          <div className="doc-grid">
            {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
              <div key={idx} className="doc-card" style={{ opacity: 0.6 }}>
                <div className="doc-card-top">
                  <div className="doc-avatar">⏳</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ height: "16px", width: "70%", background: "#e2e8f0", borderRadius: "6px", marginBottom: "8px" }} />
                    <div style={{ height: "12px", width: "50%", background: "#e2e8f0", borderRadius: "6px", marginBottom: "6px" }} />
                    <div style={{ height: "12px", width: "40%", background: "#e2e8f0", borderRadius: "6px" }} />
                  </div>
                </div>
                <div className="doc-card-bottom">
                  <div style={{ height: "16px", width: "80px", background: "#e2e8f0", borderRadius: "6px" }} />
                  <div style={{ height: "32px", width: "110px", background: "#e2e8f0", borderRadius: "10px" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error state with Retry button */}
      {!loading && loadError && (
        <div style={{ padding: "30px", textAlign: "center" }}>
          <p className="appt-error">{loadError}</p>
          <button className="doc-call-btn" style={{ marginTop: "12px" }} onClick={refetch}>
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !loadError && doctors.length === 0 && (
        <p style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
          No doctors found. Try a different search.
        </p>
      )}

      {/* Doctors Grid */}
      {!loading && !loadError && doctors.length > 0 && (
        <div className="doc-grid">
          {doctors.map((doc) => (
            <div key={doc.id} className="doc-card">
              <div className="doc-card-top">
                <div className="doc-avatar">🧑‍⚕️</div>
                <div>
                  <h3 className="doc-name">{doc.name}</h3>
                  <p className="doc-spec">{doc.specialty}</p>
                  <p className="doc-exp">{doc.experience} exp · ⭐ {doc.rating}</p>
                </div>
              </div>
              <div className="doc-card-bottom">
                <span className="doc-price">₹{doc.price} / consult</span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    className="modal-cancel-btn"
                    style={{ width: "auto", padding: "6px 14px", fontSize: "13px" }}
                    onClick={() => setProfileDoctor(doc)}
                  >
                    Profile
                  </button>
                  <button className="doc-call-btn" onClick={() => openCall(doc)}>
                    Consult Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination with Prev / Next buttons */}
      {!loading && !loadError && (doctors.length > 0 || page > 1) && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "12px", margin: "24px 0" }}>
          <button
            className="doc-filter-pill"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{ opacity: page === 1 ? 0.5 : 1, cursor: page === 1 ? "not-allowed" : "pointer" }}
          >
            ← Prev
          </button>
          <span style={{ fontWeight: 600, fontSize: "14px" }}>Page {page}</span>
          <button
            className="doc-filter-pill"
            disabled={doctors.length < PAGE_SIZE}
            onClick={() => setPage((p) => p + 1)}
            style={{ opacity: doctors.length < PAGE_SIZE ? 0.5 : 1, cursor: doctors.length < PAGE_SIZE ? "not-allowed" : "pointer" }}
          >
            Next →
          </button>
        </div>
      )}

      {/* ---------- Profile Modal ---------- */}
      {profileDoctor && (
        <div className="modal-overlay" onClick={() => setProfileDoctor(null)}>
          <div className="modal-box" style={{ maxWidth: "480px" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
              <div>
                <h3 className="modal-title">{profileDoctor.name}</h3>
                <p style={{ color: "#0284c7", fontSize: "14px", fontWeight: 600 }}>{profileDoctor.specialty}</p>
              </div>
              <span style={{ fontWeight: 700, fontSize: "13px" }}>⭐ {profileDoctor.rating} / 5.0</span>
            </div>

            <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "14px 0" }} />

            <div style={{ fontSize: "14px", lineHeight: "1.9" }}>
              <p><strong>Doctor ID:</strong> {profileDoctor.id}</p>
              <p><strong>Department:</strong> {profileDoctor.specialty}</p>
              <p><strong>Clinical Experience:</strong> {profileDoctor.experience}</p>
              <p><strong>Consultation Days:</strong> {getProfileDetails(profileDoctor).days}</p>
              <p><strong>OPD Timings:</strong> {getProfileDetails(profileDoctor).timing}</p>
              <p><strong>Hospital Branch:</strong> {getProfileDetails(profileDoctor).branch}</p>
              <p><strong>Consultation Fee:</strong> ₹{profileDoctor.price}</p>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
              <button
                className="modal-pay-btn"
                style={{ flex: 1 }}
                onClick={() => consultFromProfile(profileDoctor)}
              >
                Consult Now
              </button>
              <button
                className="modal-cancel-btn"
                style={{ flex: 1 }}
                onClick={() => setProfileDoctor(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
