import { useState, useEffect } from "react";
import PaymentModal from "./PaymentModal";
import { createHistory } from "../services/historyService";
import {
  MEDICINE_BY_CATEGORY,
  getDoctorReply,
  formatCallTime,
} from "../utils/consultationHelper";

// Handles the multi-step online consultation flow:
// pay -> connecting -> call -> prescription -> medpay -> delivered
export default function DoctorConsultModal({ doctor, username, onClose }) {
  const [step, setStep] = useState("pay");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [replyNumber, setReplyNumber] = useState(0);
  const [category, setCategory] = useState("general");
  const [callSeconds, setCallSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Increment consultation call timer every second while live
  useEffect(() => {
    if (step !== "call") return;
    const timer = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  function onConsultPaySuccess() {
    setStep("connecting");
    setTimeout(() => {
      setCallSeconds(0);
      setStep("call");
      setMessages([
        {
          from: "doctor",
          text: `Hello! I am ${doctor.name}. What symptoms are you experiencing today?`,
        },
      ]);
    }, 1500);
  }

  function sendMessage() {
    if (!input.trim()) return;

    const updated = [...messages, { from: "me", text: input }];
    setMessages(updated);

    const result = getDoctorReply(input, replyNumber);
    setReplyNumber((prev) => prev + 1);
    setCategory(result.category);
    setInput("");

    setTimeout(() => {
      setMessages((curr) => [...curr, { from: "doctor", text: result.reply }]);
    }, 600);
  }

  async function saveConsult(medicineOrdered) {
    if (saving) return false;
    setSaving(true);
    setSaveError("");

    const med = MEDICINE_BY_CATEGORY[category];
    const payload = {
      username,
      type: "consult",
      date: new Date().toLocaleDateString(),
      doctor: doctor.name,
      duration: formatCallTime(callSeconds),
      medicine: med.name,
      medicineDescription: med.description,
      medicineOrdered,
      time: Date.now(),
    };

    try {
      await createHistory(payload);
      return true;
    } catch (err) {
      setSaveError(err?.message || "Could not save consultation history. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  if (step === "pay") {
    return (
      <PaymentModal
        title={`Consultation Fee — ${doctor.name}`}
        amount={doctor.price}
        onClose={onClose}
        onSuccess={onConsultPaySuccess}
      />
    );
  }

  if (step === "connecting") {
    return (
      <div className="modal-overlay">
        <div className="modal-box" style={{ textAlign: "center", padding: "32px" }}>
          <div className="call-avatar" style={{ fontSize: "36px", marginBottom: "16px" }}>🧑‍⚕️</div>
          <h3 className="modal-title">Connecting to {doctor.name}...</h3>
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
              <div className="call-doc-name">{doctor.name}</div>
              <div className="call-doc-spec">{doctor.specialty} · Live</div>
            </div>
          </div>
          <div className="call-timer-box">
            <span className="call-dot" />
            <span className="call-timer">{formatCallTime(callSeconds)}</span>
          </div>
          <button className="call-end-btn" onClick={() => setStep("prescription")}>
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

  const med = MEDICINE_BY_CATEGORY[category];

  if (step === "prescription") {
    return (
      <div className="modal-overlay">
        <div className="modal-box" style={{ maxWidth: "480px" }}>
          <h3 className="modal-title">Prescription Summary</h3>
          <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "16px" }}>
            Consultation with {doctor.name} ({formatCallTime(callSeconds)})
          </p>
          <div className="presc-card">
            <h4 style={{ fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>{med.name}</h4>
            <p style={{ fontSize: "13px", color: "#475569", marginBottom: "8px" }}>{med.description}</p>
            {med.price > 0 && <p style={{ fontWeight: 700, color: "#0284c7" }}>Price: ₹{med.price}</p>}
          </div>

          {saveError && <p className="appt-error" style={{ marginTop: 12 }}>{saveError}</p>}

          <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
            {med.price > 0 && (
              <button
                className="modal-pay-btn"
                style={{ flex: 1 }}
                disabled={saving}
                onClick={() => {
                  setSaveError("");
                  setStep("medpay");
                }}
              >
                Order Medicine (₹{med.price})
              </button>
            )}
            <button
              className="modal-cancel-btn"
              style={{ flex: 1 }}
              disabled={saving}
              onClick={async () => {
                const saved = await saveConsult(false);
                if (saved) onClose();
              }}
            >
              {saving ? "Saving..." : "Done / Close"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === "medpay") {
    return (
      <>
        <PaymentModal
          title={`Order Prescription — ${med.name}`}
          amount={med.price}
          onClose={() => {
            setSaveError("");
            setStep("prescription");
          }}
          onSuccess={async () => {
            const saved = await saveConsult(true);
            if (saved) setStep("delivered");
          }}
        />
        {saveError && (
          <div className="emg3-toast bad" style={{ zIndex: 1100 }} role="alert">
            {saveError}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ textAlign: "center", padding: "32px" }}>
        <div style={{ fontSize: "40px", marginBottom: "12px" }}>🚚</div>
        <h3 className="modal-title">Order Dispatched!</h3>
        <p style={{ color: "#64748b", margin: "12px 0 20px 0" }}>
          Your prescribed medicines have been ordered and will arrive within 5 minutes.
        </p>
        <button className="modal-pay-btn" onClick={onClose}>
          Back to Doctors
        </button>
      </div>
    </div>
  );
}
