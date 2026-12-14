// Shared helpers and lookup data for online doctor consultations.

export const MEDICINE_BY_CATEGORY = {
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

const SYMPTOM_RULES = [
  {
    category: "fever",
    keywords: ["fever", "temperature", "hot"],
    replies: [
      "How many days have you had the fever? Is it accompanied by chills?",
      "Take Paracetamol 500mg twice daily after meals.",
      "Stay well hydrated and monitor your temperature regularly.",
    ],
  },
  {
    category: "cold",
    keywords: ["cold", "sneeze", "runny"],
    replies: [
      "Is your nose blocked or runny? Any sore throat?",
      "Try warm steam inhalation twice daily for relief.",
      "Take Cetirizine 10mg before bed if sneezing persists.",
    ],
  },
  {
    category: "cough",
    keywords: ["cough", "throat"],
    replies: [
      "Is it a dry cough or with mucus?",
      "Take 10ml cough syrup three times a day after meals.",
      "Gargle with warm salt water twice daily.",
    ],
  },
  {
    category: "cancer",
    keywords: ["cancer", "tumor", "lump"],
    replies: [
      "This requires comprehensive diagnostic tests. Please visit an oncology specialist.",
      "We recommend booking an urgent in-person hospital consult.",
      "I'm noting this in your medical report.",
    ],
  },
];

const DEFAULT_REPLIES = [
  "I understand your concern. Please tell me more about how long you've felt this.",
  "Okay, have you taken any medication so far?",
  "Understood. Take adequate rest and drink plenty of warm fluids.",
];

export function getDoctorReply(userText, replyNumber) {
  const text = userText.toLowerCase();
  const matched = SYMPTOM_RULES.find((rule) =>
    rule.keywords.some((word) => text.includes(word))
  );

  const category = matched ? matched.category : "general";
  const replies = matched ? matched.replies : DEFAULT_REPLIES;
  const reply = replies[Math.min(replyNumber, replies.length - 1)];

  return { reply, category };
}

export function formatCallTime(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function getDoctorProfileDetails(doctor) {
  const index = Math.max(0, Number(doctor.id) - 1);
  const days = ["Monday - Saturday", "Monday - Friday", "Tuesday - Sunday"];
  const timings = ["09:00 AM - 05:00 PM", "10:00 AM - 06:00 PM", "08:00 AM - 02:00 PM"];
  const wings = ["A", "B", "C"];

  return {
    days: days[index % days.length],
    timing: timings[index % timings.length],
    branch: `MediSync Central Healthcare, Wing ${wings[index % wings.length]}`,
  };
}
