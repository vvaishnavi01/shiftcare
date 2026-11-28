import { initializeApp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app-check.js";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-ai.js";

const firebaseConfig = {
  apiKey: "AIzaSyC-g07X8tjdeyRB0pLEJZJqmb_AzAiTvA0",
  authDomain: "shiftcare-952c8.firebaseapp.com",
  projectId: "shiftcare-952c8",
  storageBucket: "shiftcare-952c8.firebasestorage.app",
  messagingSenderId: "723260357378",
  appId: "1:723260357378:web:13e339c048cd9cf29ee01b",
  measurementId: "G-127ZQ1B2WG"
};

const app = initializeApp(firebaseConfig);

// Uses self.FIREBASE_APPCHECK_DEBUG_TOKEN = true set in index.html for local testing
initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider("local-debug-placeholder"),
  isTokenAutoRefreshEnabled: true
});

const ai = getAI(app, { backend: new GoogleAIBackend() });
const model = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: { model: "gemini-2.5-flash" }
});

const SAMPLE_WARD_ENTRIES = [
  {
    patient: "PT-201 (Sample)",
    wardBed: "Ward B · Bed 01",
    shift: "Morning (07:00–14:00)",
    priority: "Urgent",
    seasonTag: "Monsoon Fever Surge",
    bp: "96/62 mmHg",
    note: "Sample febrile illness, oral fluids & rest",
    med: "Sample Med A 10mg @ 08:00",
    pending: "Recheck BP & hydration log in 60 mins",
    staff: "Staff R. Rao / Dr. K. Nair"
  },
  {
    patient: "PT-202 (Sample)",
    wardBed: "Ward B · Bed 02",
    shift: "Morning (07:00–14:00)",
    priority: "Watch",
    seasonTag: "Respiratory Surge",
    bp: "132/82 mmHg",
    note: "Sample mild cough & breathlessness, upright rest",
    med: "Sample Inhaler B 2 puffs @ 08:30",
    pending: "Reassess breathing comfort & SpO2 note at 12:00",
    staff: "Staff S. Das / Dr. K. Nair"
  },
  {
    patient: "PT-203 (Sample)",
    wardBed: "Ward B · Bed 03",
    shift: "Morning (07:00–14:00)",
    priority: "Routine",
    seasonTag: "General",
    bp: "120/76 mmHg",
    note: "Sample post-minor procedure, ambulating with aid",
    med: "Sample Med C 5mg @ 09:00",
    pending: "Routine evening discharge checklist review",
    staff: "Staff R. Rao / Dr. M. Sen"
  },
  {
    patient: "PT-204 (Sample)",
    wardBed: "Ward B · Bed 04",
    shift: "Morning (07:00–14:00)",
    priority: "Routine",
    seasonTag: "Monsoon Fever Surge",
    bp: "118/74 mmHg",
    note: "Sample recovering fever case, appetite improving",
    med: "Sample Med A 5mg @ 09:15",
    pending: "Continue oral intake log",
    staff: "Staff S. Das / Dr. M. Sen"
  }
];

const STORAGE_KEY = "shiftcare_ward_entries_v2";

const form = document.getElementById("careForm");
const submitBtn = document.getElementById("submitBtn");
const clearBtn = document.getElementById("clearBtn");
const loadSampleBtn = document.getElementById("loadSampleBtn");
const sbarBtn = document.getElementById("sbarBtn");
const copyBtn = document.getElementById("copyBtn");
const filterShift = document.getElementById("filterShift");

const output = document.getElementById("output");
const statusText = document.getElementById("statusText");
const routeBadge = document.getElementById("routeBadge");
const kpiRoute = document.getElementById("kpiRoute");
const kpiTotal = document.getElementById("kpiTotal");
const kpiAlert = document.getElementById("kpiAlert");
const kpiSurge = document.getElementById("kpiSurge");
const logBody = document.getElementById("logBody");

const handoverFrom = document.getElementById("handoverFrom");
const handoverTo = document.getElementById("handoverTo");
const sigCanvas = document.getElementById("sigCanvas");
const clearSigBtn = document.getElementById("clearSigBtn");
const attestBtn = document.getElementById("attestBtn");
const attestBox = document.getElementById("attestBox");

const ctx = sigCanvas.getContext("2d");
let drawing = false;
let hasSignature = false;
let lastAttestation = null;

function clearSignature() {
  ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
  hasSignature = false;
}

function getCanvasPoint(evt) {
  const rect = sigCanvas.getBoundingClientRect();
  const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
  const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
  const scaleX = sigCanvas.width / rect.width;
  const scaleY = sigCanvas.height / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

sigCanvas.addEventListener("pointerdown", (e) => {
  drawing = true;
  hasSignature = true;
  const pt = getCanvasPoint(e);
  ctx.beginPath();
  ctx.moveTo(pt.x, pt.y);
});

sigCanvas.addEventListener("pointermove", (e) => {
  if (!drawing) return;
  const pt = getCanvasPoint(e);
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#0f172a";
  ctx.lineTo(pt.x, pt.y);
  ctx.stroke();
});

window.addEventListener("pointerup", () => {
  drawing = false;
});

clearSigBtn.addEventListener("click", clearSignature);

function loadEntries() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function createCell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

function createPriorityCell(priority) {
  const td = document.createElement("td");
  const span = document.createElement("span");
  span.className = "badge";
  if (priority === "Urgent") span.classList.add("badge-urgent");
  else if (priority === "Watch") span.classList.add("badge-watch");
  else span.classList.add("badge-routine");
  span.textContent = priority;
  td.appendChild(span);
  return td;
}

function updateKpis(entries) {
  kpiTotal.textContent = String(entries.length);
  const alerts = entries.filter((e) => e.priority === "Urgent" || e.priority === "Watch").length;
  const surges = entries.filter((e) => e.seasonTag && e.seasonTag !== "General").length;
  kpiAlert.textContent = String(alerts);
  kpiSurge.textContent = String(surges);
}

function renderEntries(entries) {
  updateKpis(entries);
  const selectedShift = filterShift.value;
  const filtered = selectedShift === "ALL" ? entries : entries.filter((e) => e.shift === selectedShift);

  logBody.replaceChildren();
  if (filtered.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = "No sample shift entries match the current filter.";
    tr.appendChild(td);
    logBody.appendChild(tr);
    return;
  }

  for (const e of filtered) {
    const tr = document.createElement("tr");
    tr.appendChild(createCell(`${e.patient}\n${e.wardBed}`));
    tr.appendChild(createCell(`${e.shift}\n${e.seasonTag}`));
    tr.appendChild(createPriorityCell(e.priority));
    tr.appendChild(createCell(`${e.note}\nBP: ${e.bp}`));
    tr.appendChild(createCell(`Med: ${e.med}\nPending: ${e.pending}`));
    tr.appendChild(createCell(e.staff));
    logBody.appendChild(tr);
  }
}

function detectInferenceRoute(res) {
  const direct = res?.response?.inferenceSource;
  if (typeof direct === "string" && direct.trim()) {
    return direct.trim().toLowerCase();
  }
  const candidate = res?.response?.candidates?.[0];
  if (candidate && typeof candidate === "object") {
    return "in_cloud";
  }
  return "hybrid_resolved";
}

function setBusy(busy) {
  submitBtn.disabled = busy;
  clearBtn.disabled = busy;
  loadSampleBtn.disabled = busy;
  sbarBtn.disabled = busy;
  attestBtn.disabled = busy;
}

async function runAiPrompt(prompt, statusLabel) {
  setBusy(true);
  statusText.textContent = statusLabel;
  output.textContent = "Generating sample shift handover output...";

  try {
    const res = await model.generateContent(prompt);
    const text = res.response.text().trim();
    const route = detectInferenceRoute(res);

    routeBadge.textContent = route;
    kpiRoute.textContent = route;
    statusText.textContent = "Completed";
    output.textContent = text || "(Empty summary returned)";
  } catch (err) {
    statusText.textContent = "Error";
    routeBadge.textContent = "error";
    kpiRoute.textContent = "error";
    output.textContent = "Error: " + (err?.message || String(err));
  } finally {
    setBusy(false);
  }
}

async function sha256Hex(message) {
  const data = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

attestBtn.addEventListener("click", async () => {
  const fromVal = handoverFrom.value.trim() || "Unspecified Sample Staff";
  const toVal = handoverTo.value.trim() || "Unspecified Sample Receiver";
  const timestamp = new Date().toISOString();
  const sigMarker = hasSignature ? sigCanvas.toDataURL("image/png").slice(-32) : "NO_CANVAS_STROKE";
  const payload = `${timestamp}|from=${fromVal}|to=${toVal}|sig=${sigMarker}|summary=${output.textContent}`;
  const digest = await sha256Hex(payload);

  lastAttestation = { fromVal, toVal, timestamp, hasSignature, digest };

  attestBox.innerHTML = "";
  const lines = [
    ["Attestation Status:", hasSignature ? "Signed & Hashed (Demo Workflow)" : "Signed Without Canvas Stroke (Demo Workflow)"],
    ["From -> To:", `${fromVal} -> ${toVal}`],
    ["Timestamp:", timestamp],
    ["SHA-256 Digest:", digest]
  ];
  for (const [label, val] of lines) {
    const div = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = `${label} `;
    div.appendChild(strong);
    const span = document.createElement("span");
    if (label.includes("SHA-256")) span.className = "mono";
    span.textContent = val;
    div.appendChild(span);
    attestBox.appendChild(div);
  }
});

loadSampleBtn.addEventListener("click", () => {
  saveEntries([...SAMPLE_WARD_ENTRIES]);
  renderEntries(loadEntries());
  statusText.textContent = "Sample ward loaded";
  output.textContent = "Loaded 4 fictional sample ward entries (PT-201 to PT-204). Click 'Generate Full-Shift SBAR Handover' to summarize all sample entries.";
});

clearBtn.addEventListener("click", () => {
  sessionStorage.removeItem(STORAGE_KEY);
  lastAttestation = null;
  clearSignature();
  renderEntries([]);
  statusText.textContent = "Cleared";
  routeBadge.textContent = "none";
  kpiRoute.textContent = "none";
  output.textContent = "Sample shift entries cleared.";
  attestBox.innerHTML =
    '<div><strong>Attestation Status:</strong> Not yet signed</div><div><strong>From -&gt; To:</strong> —</div><div><strong>Timestamp:</strong> —</div><div><strong>SHA-256 Digest:</strong> <span class="mono">—</span></div>';
});

filterShift.addEventListener("change", () => {
  renderEntries(loadEntries());
});

copyBtn.addEventListener("click", async () => {
  const attText = lastAttestation
    ? `\n\n[Demo Attestation: ${lastAttestation.fromVal} -> ${lastAttestation.toVal} @ ${lastAttestation.timestamp} | SHA-256: ${lastAttestation.digest}]`
    : "";
  try {
    await navigator.clipboard.writeText(output.textContent + attText);
    statusText.textContent = "Copied to clipboard";
  } catch {
    statusText.textContent = "Copy unavailable";
  }
});

sbarBtn.addEventListener("click", async () => {
  const entries = loadEntries();
  if (entries.length === 0) {
    statusText.textContent = "No entries";
    output.textContent = "Please log a sample entry or click 'Load Sample Ward (4 Beds)' first.";
    return;
  }

  const formattedList = entries
    .map(
      (e, idx) =>
        `${idx + 1}. ${e.patient} (${e.wardBed}) | Shift: ${e.shift} | Priority: ${e.priority} | Tag: ${e.seasonTag} | BP: ${e.bp} | Condition/Note: ${e.note} | Med: ${e.med} | Pending: ${e.pending} | Staff: ${e.staff}`
    )
    .join("\n");

  const prompt = `Create a structured SBAR shift handover (Situation, Background, Assessment, Recommendation/Pending Actions) across these fictional sample ward entries for organizational workflow demonstration only (not medical advice). Highlight Urgent and Watch items and seasonal surge tags clearly:\n\n${formattedList}`;
  await runAiPrompt(prompt, "Generating SBAR handover...");
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const entry = {
    patient: document.getElementById("patient").value.trim(),
    wardBed: document.getElementById("wardBed").value.trim(),
    shift: document.getElementById("shift").value,
    priority: document.getElementById("priority").value,
    seasonTag: document.getElementById("seasonTag").value,
    bp: document.getElementById("bp").value.trim(),
    note: document.getElementById("note").value.trim(),
    med: document.getElementById("med").value.trim(),
    pending: document.getElementById("pending").value.trim(),
    staff: document.getElementById("staff").value.trim()
  };

  if (Object.values(entry).some((v) => !v)) {
    statusText.textContent = "Validation error";
    output.textContent = "Please complete all sample care entry fields.";
    return;
  }

  const entries = loadEntries();
  entries.unshift(entry);
  saveEntries(entries);
  renderEntries(entries);

  const prompt = `Summarize this single fictional sample care entry concisely for a shift handover (organizational workflow aid only, not medical advice):
Patient: ${entry.patient} (${entry.wardBed})
Shift & Tag: ${entry.shift} | ${entry.seasonTag}
Priority: ${entry.priority}
Condition & Note: ${entry.note}
BP: ${entry.bp}
Medication & Time: ${entry.med}
Pending Action: ${entry.pending}
Staff/Doctor: ${entry.staff}`;

  await runAiPrompt(prompt, "Summarizing sample entry...");
});

renderEntries(loadEntries());