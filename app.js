// Impact Ledger — fast prototype
// - LocalStorage persistence
// - Hardcoded "AI" generation for impact statements
// - Optional future OpenAI integration placeholder (disabled by default)

const STORAGE_KEYS = {
  entries: "impact_ledger_entries_v1",
  settings: "impact_ledger_settings_v1",
};

const DEFAULT_SETTINGS = {
  useAi: false,
  apiKey: "",
};

// --- DOM helpers
const $ = (sel) => document.querySelector(sel);

const entryForm = $("#entryForm");
const categoryEl = $("#category");
const timeSpentEl = $("#timeSpent");
const benefitedEl = $("#benefited");
const whatDidYouDoEl = $("#whatDidYouDo");

const impactStatementEl = $("#impactStatement");
const skillsEl = $("#skills");
const reviewBulletsEl = $("#reviewBullets");

const entriesCountEl = $("#entriesCount");
const totalTimeEl = $("#totalTime");
const topCategoryEl = $("#topCategory");
const byCategoryEl = $("#byCategory");
const byBenefitedEl = $("#byBenefited");

const modeBadgeEl = $("#modeBadge");

// buttons
const clearBtn = $("#clearBtn");
const resetBtn = $("#resetBtn");
const exportBtn = $("#exportBtn");
const demoBtn = $("#demoBtn");
const copyImpactBtn = $("#copyImpactBtn");
const copyBulletsBtn = $("#copyBulletsBtn");

// export modal
const exportModal = $("#exportModal");
const exportText = $("#exportText");
const closeExport = $("#closeExport");
const copyExport = $("#copyExport");

// settings modal
const settingsBtn = $("#settingsBtn");
const settingsModal = $("#settingsModal");
const closeSettings = $("#closeSettings");
const apiKeyEl = $("#apiKey");
const toggleAiBtn = $("#toggleAi");
const saveSettingsBtn = $("#saveSettings");

// toast
const toast = $("#toast");
const toastInner = $("#toastInner");

// --- storage
function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.entries) || "[]");
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
}

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || "{}")) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

// --- utilities
function minutesToHours(mins) {
  const hours = mins / 60;
  if (hours < 1) return `${mins}m`;
  // show 1 decimal when not whole
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded}h`;
}

function nowIso() {
  return new Date().toISOString();
}

function showToast(msg) {
  toast.classList.remove("hidden");
  toastInner.textContent = msg;
  toastInner.classList.add("toast-enter");
  requestAnimationFrame(() => toastInner.classList.add("toast-enter-active"));
  setTimeout(() => {
    toast.classList.add("hidden");
    toastInner.classList.remove("toast-enter-active");
  }, 1200);
}

function badge(text) {
  const span = document.createElement("span");
  span.className = "inline-flex items-center rounded-full bg-white px-2 py-1 text-xs font-medium text-slate-700 border border-slate-200";
  span.textContent = text;
  return span;
}

// --- hardcoded "AI" generator (rule-based, but polished)
const SKILL_MAP = {
  "Mentorship": ["Talent development", "Coaching", "Leadership"],
  "Recruiting": ["Talent acquisition", "Firm building", "Judgment"],
  "DEI / Community": ["Inclusive leadership", "Culture building", "Community impact"],
  "Culture / Team Health": ["Team effectiveness", "Operating rhythm", "Leadership"],
  "Knowledge Building": ["Knowledge creation", "Capability building", "Leverage"],
  "Other": ["Ownership", "Leadership", "Impact orientation"],
};

function generateImpact(entry) {
  const cat = entry.category;
  const mins = entry.minutes;
  const benefited = entry.benefited;
  const what = (entry.what || "").trim();

  const timePhrase =
    mins <= 15 ? "quickly" :
    mins <= 30 ? "efficiently" :
    mins <= 60 ? "in a focused effort" :
    "through sustained effort";

  const benefitedPhrase = benefited === "Individual" ? "an individual colleague"
    : benefited === "Case team" ? "a case team"
    : benefited === "Office" ? "the office"
    : benefited === "Community / Affinity team" ? "a community/affinity team"
    : "the firm";

  // If user wrote nothing, we still create a decent statement
  const action = what.length
    ? what.replace(/\s+/g, " ").replace(/^\w/, (c) => c.toUpperCase())
    : `Contributed to ${cat.toLowerCase()} work supporting ${benefitedPhrase}.`;

  // Impact statement (Bain-ish, not too fluffy)
  const impactStatement =
    `${action} ${timePhrase}, strengthening outcomes for ${benefitedPhrase} and reducing friction for others.`;

  // Bullets: crisp, measurable-ish without making up numbers
  const bullets = [
    `Drove ${cat.toLowerCase()} contributions that improved team leverage and effectiveness.`,
    `Created clearer structure and follow-through for ${benefitedPhrase}, reducing dependency on a few individuals.`,
    `Reinforced Bain culture through consistent “firm building” contributions outside core case delivery.`,
  ];

  // Skills
  const skills = SKILL_MAP[cat] || SKILL_MAP["Other"];

  return { impactStatement, bullets, skills };
}

// --- optional OpenAI integration placeholder (not required for prototype)
// NOTE: This is intentionally minimal and may require CORS/proxy depending on deployment.
// For hackathon, hardcoded mode is enough.
async function generateImpactWithAI(entry, apiKey) {
  // Fallback if no key
  if (!apiKey) return generateImpact(entry);

  // If you decide to wire this up later, you can use fetch here.
  // Keeping as placeholder so the UI can show "AI-ready".
  // Return hardcoded for now to avoid key issues.
  return generateImpact(entry);
}

// --- render
function renderLatestOutput(entry, output) {
  impactStatementEl.textContent = output.impactStatement;

  // skills chips
  skillsEl.innerHTML = "";
  output.skills.forEach((s) => skillsEl.appendChild(badge(s)));

  // bullets
  reviewBulletsEl.innerHTML = "";
  output.bullets.forEach((b) => {
    const li = document.createElement("li");
    li.textContent = b;
    reviewBulletsEl.appendChild(li);
  });
}

function computeStats(entries) {
  const totalMinutes = entries.reduce((sum, e) => sum + (e.minutes || 0), 0);

  const byCategory = {};
  const byBenefited = {};
  for (const e of entries) {
    byCategory[e.category] = (byCategory[e.category] || 0) + e.minutes;
    byBenefited[e.benefited] = (byBenefited[e.benefited] || 0) + e.minutes;
  }

  const topCat = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  return { totalMinutes, byCategory, byBenefited, topCat };
}

function renderBars(containerEl, dataObj, totalMinutes) {
  containerEl.innerHTML = "";
  const entries = Object.entries(dataObj).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    const p = document.createElement("p");
    p.className = "text-sm text-slate-500";
    p.textContent = "No data yet. Log a few entries to see trends.";
    containerEl.appendChild(p);
    return;
  }

  for (const [label, mins] of entries) {
    const pct = totalMinutes > 0 ? Math.round((mins / totalMinutes) * 100) : 0;

    const row = document.createElement("div");
    row.className = "space-y-1";

    const top = document.createElement("div");
    top.className = "flex items-center justify-between text-sm";
    top.innerHTML = `<span class="font-medium text-slate-900">${label}</span><span class="text-slate-500">${minutesToHours(mins)} • ${pct}%</span>`;

    const barWrap = document.createElement("div");
    barWrap.className = "h-2 w-full rounded-full bg-white border border-slate-200 overflow-hidden";

    const bar = document.createElement("div");
    bar.className = "h-full rounded-full bg-brand";
    bar.style.width = `${pct}%`;

    barWrap.appendChild(bar);
    row.appendChild(top);
    row.appendChild(barWrap);
    containerEl.appendChild(row);
  }
}

function renderDashboard(entries) {
  const { totalMinutes, byCategory, byBenefited, topCat } = computeStats(entries);

  entriesCountEl.textContent = String(entries.length);
  totalTimeEl.textContent = minutesToHours(totalMinutes);
  topCategoryEl.textContent = topCat;

  renderBars(byCategoryEl, byCategory, totalMinutes);
  renderBars(byBenefitedEl, byBenefited, totalMinutes);
}

function buildExportNarrative(entries) {
  if (entries.length === 0) {
    return "No entries yet. Log a few contributions to export a narrative.";
  }

  // Use last ~6 entries for export (keeps it short)
  const recent = [...entries].slice(-6).reverse();

  const lines = [];
  lines.push("Invisible work / firm building contributions (Impact Ledger):");
  lines.push("");

  // Convert each entry into a bullet using our generator
  for (const e of recent) {
    const out = generateImpact(e);
    lines.push(`• ${out.impactStatement}`);
  }

  lines.push("");
  lines.push("Themes / signals:");
  const categories = {};
  for (const e of entries) categories[e.category] = (categories[e.category] || 0) + e.minutes;
  const top3 = Object.entries(categories).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);

  lines.push(`• Primary areas: ${top3.join(", ") || "—"}`);
  lines.push("• Signals: leadership, coaching, culture/firm building, and operating cadence (as applicable)");
  lines.push("");
  lines.push("Note: Entries are self-recorded for clarity/recall; stored locally for privacy.");

  return lines.join("\n");
}

// --- app flow
let entries = loadEntries();
let settings = loadSettings();

function updateModeBadge() {
  const mode = settings.useAi ? "AI (if key present)" : "Hardcoded";
  modeBadgeEl.textContent = `Mode: ${mode}`;
}

async function handleGenerate(entry) {
  if (settings.useAi) {
    return await generateImpactWithAI(entry, settings.apiKey);
  }
  return generateImpact(entry);
}

// initial render
renderDashboard(entries);
updateModeBadge();

// pre-populate skills chips with empty state
skillsEl.innerHTML = "";
["Leadership", "Firm building", "Talent development"].forEach((s) => skillsEl.appendChild(badge(s)));

// --- events
entryForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const entry = {
    id: crypto?.randomUUID?.() || String(Date.now()),
    createdAt: nowIso(),
    category: categoryEl.value,
    minutes: Number(timeSpentEl.value),
    benefited: benefitedEl.value,
    what: whatDidYouDoEl.value,
  };

  // Save
  entries.push(entry);
  saveEntries(entries);

  // Generate output
  const output = await handleGenerate(entry);
  renderLatestOutput(entry, output);

  // Dashboard update
  renderDashboard(entries);

  // UX
  showToast("Saved entry + generated impact.");
  whatDidYouDoEl.value = "";
});

clearBtn.addEventListener("click", () => {
  whatDidYouDoEl.value = "";
  showToast("Cleared input.");
});

resetBtn.addEventListener("click", () => {
  const ok = confirm("Reset all local data? This cannot be undone.");
  if (!ok) return;
  entries = [];
  saveEntries(entries);
  renderDashboard(entries);
  impactStatementEl.textContent = "Log an entry to generate a crisp, leadership-ready statement.";
  skillsEl.innerHTML = "";
  reviewBulletsEl.innerHTML = "";
  showToast("Reset complete.");
});

exportBtn.addEventListener("click", () => {
  exportText.value = buildExportNarrative(entries);
  exportModal.classList.remove("hidden");
});

closeExport.addEventListener("click", () => exportModal.classList.add("hidden"));
copyExport.addEventListener("click", async () => {
  await navigator.clipboard.writeText(exportText.value);
  showToast("Copied narrative.");
});

// Copy buttons
copyImpactBtn.addEventListener("click", async () => {
  await navigator.clipboard.writeText(impactStatementEl.textContent || "");
  showToast("Copied impact statement.");
});

copyBulletsBtn.addEventListener("click", async () => {
  const bullets = Array.from(reviewBulletsEl.querySelectorAll("li")).map((li) => `• ${li.textContent}`).join("\n");
  await navigator.clipboard.writeText(bullets);
  showToast("Copied bullets.");
});

// Demo data
demoBtn.addEventListener("click", async () => {
  const ok = confirm("Load demo entries? This will add sample data to your current ledger.");
  if (!ok) return;

  const demo = [
    {
      id: "demo-1",
      createdAt: nowIso(),
      category: "Mentorship",
      minutes: 30,
      benefited: "Individual",
      what: "Mentored 2 ACs on storyline and analysis approach; gave actionable feedback on first deliverables.",
    },
    {
      id: "demo-2",
      createdAt: nowIso(),
      category: "Recruiting",
      minutes: 60,
      benefited: "Office",
      what: "Led candidate prep session and structured interview coaching for new interviewers.",
    },
    {
      id: "demo-3",
      createdAt: nowIso(),
      category: "DEI / Community",
      minutes: 45,
      benefited: "Community / Affinity team",
      what: "Coordinated a small-group circle to improve connection and retention for underrepresented colleagues.",
    },
    {
      id: "demo-4",
      createdAt: nowIso(),
      category: "Culture / Team Health",
      minutes: 15,
      benefited: "Case team",
      what: "Ran weekly team health check-in and reset working norms to reduce friction and improve follow-through.",
    },
  ];

  entries = entries.concat(demo);
  saveEntries(entries);
  renderDashboard(entries);

  // Render latest output to show wow immediately
  const output = await handleGenerate(demo[0]);
  renderLatestOutput(demo[0], output);

  showToast("Demo loaded.");
});

// Settings modal
settingsBtn.addEventListener("click", () => {
  apiKeyEl.value = settings.apiKey || "";
  settingsModal.classList.remove("hidden");
});

closeSettings.addEventListener("click", () => settingsModal.classList.add("hidden"));

toggleAiBtn.addEventListener("click", () => {
  settings.useAi = !settings.useAi;
  updateModeBadge();
  showToast(settings.useAi ? "AI mode enabled (fallback if no key)." : "Hardcoded mode enabled.");
});

saveSettingsBtn.addEventListener("click", () => {
  settings.apiKey = apiKeyEl.value.trim();
  saveSettings(settings);
  updateModeBadge();
  settingsModal.classList.add("hidden");
  showToast("Settings saved.");
});

// Close modals on background click
exportModal.addEventListener("click", (e) => {
  if (e.target === exportModal) exportModal.classList.add("hidden");
});
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) settingsModal.classList.add("hidden");
});
