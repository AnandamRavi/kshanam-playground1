/* Shared data loader for the public Kshanam playground.
   Editable host content comes from the separate demo Apps Script backend.
   Reference content (Party, FAQ, Travel and RSVP Questions) stays read-only
   in the original published spreadsheet. */
let __demoTemplatePromise = null;

async function loadDemoTemplate() {
  if (!__demoTemplatePromise) {
    __demoTemplatePromise = (async () => {
      if (!CONFIG.DEMO_BACKEND_URL) throw new Error("Demo backend is not configured.");
      const url = CONFIG.DEMO_BACKEND_URL + (CONFIG.DEMO_BACKEND_URL.includes("?") ? "&" : "?") + "action=template";
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load demo data: " + response.status);
      const payload = await response.json();
      if (!payload || payload.success !== true) throw new Error("The demo backend did not return a valid template.");
      return payload;
    })().catch((error) => {
      __demoTemplatePromise = null;
      throw error;
    });
  }
  return __demoTemplatePromise;
}

function demoTableRows(table) {
  if (!Array.isArray(table) || !table.length) return [];
  if (!Array.isArray(table[0])) return table;
  const headers = table[0].map((value) => String(value || "").trim());
  return table.slice(1).filter((row) => Array.isArray(row) && row.some((cell) => String(cell == null ? "" : cell).trim() !== ""))
    .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] == null ? "" : String(row[index])])));
}

async function fetchDemoTab(tabName) {
  const payload = await loadDemoTemplate();
  const key = String(tabName || "").toLowerCase();
  const property = Object.keys(payload).find((name) => name.toLowerCase() === key);
  if (!property) throw new Error("The demo backend did not return the " + tabName + " tab.");
  return demoTableRows(payload[property]);
}

async function loadDemoSettings() {
  const rows = await fetchDemoTab("settings");
  const settings = {};
  rows.forEach((row) => {
    const key = String(row.Key || "").trim();
    const value = String(row.Value || "").trim();
    if (key) settings[key] = /^<\\s*(enter|add|optional)\\b[\\s\\S]*>$/i.test(value) ? "" : value;
  });
  return settings;
}
