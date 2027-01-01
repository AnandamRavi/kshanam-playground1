/* Shared data loader for the public Kshanam playground. */
let __demoTemplatePromise = null;
const DEMO_DRAFT_KEY = "kshanam.playground.previewDraft.v1";

function applyDemoDraft(payload) {
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(DEMO_DRAFT_KEY) || "null"); } catch (e) {}
  if (!draft) return payload;
  const tableFromRows = (original, rows, keyName) => {
    if (!Array.isArray(original) || !original.length || !Array.isArray(rows)) return original;
    const headers = original[0].map(v => String(v || "").trim());
    const idKey = headers.includes(keyName) ? keyName : null;
    const originalRows = original.slice(1).map(row => row.slice());
    rows.forEach((item, index) => {
      let target = idKey && item[idKey] ? originalRows.findIndex(row => String(row[headers.indexOf(idKey)] || "") === String(item[idKey])) : index;
      if (target < 0) target = index;
      if (!originalRows[target]) originalRows[target] = headers.map(() => "");
      headers.forEach((header, col) => {
        if (Object.prototype.hasOwnProperty.call(item, header)) originalRows[target][col] = item[header] == null ? "" : String(item[header]);
      });
    });
    return [headers, ...originalRows];
  };
  const settings = Object.assign({}, draft.pageContent && draft.pageContent.settings || {}, draft.inviteDesign || {});
  if (Array.isArray(payload.settings) && settings) {
    const rows = payload.settings.map(row => row.slice());
    const keyCol = rows[0].indexOf("Key"), valueCol = rows[0].indexOf("Value");
    Object.keys(settings).forEach(key => {
      const i = rows.findIndex((row, n) => n > 0 && String(row[keyCol]) === key);
      if (i >= 0) rows[i][valueCol] = settings[key];
      else rows.push([key, settings[key]]);
    });
    payload.settings = rows;
  }
  if (draft.pageContent && Array.isArray(draft.pageContent.story)) payload.story = tableFromRows(payload.story, draft.pageContent.story, "Order");
  if (draft.sheetData && Array.isArray(draft.sheetData.events)) payload.events = tableFromRows(payload.events, draft.sheetData.events, "ID");
  return payload;
}

async function loadDemoTemplate() {
  if (!__demoTemplatePromise) {
    __demoTemplatePromise = (async () => {
      if (!CONFIG.DEMO_BACKEND_URL) throw new Error("Demo backend is not configured.");
      const url = CONFIG.DEMO_BACKEND_URL + (CONFIG.DEMO_BACKEND_URL.includes("?") ? "&" : "?") + "action=template";
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load demo data: " + response.status);
      const payload = await response.json();
      if (!payload || payload.success !== true) throw new Error("The demo backend did not return a valid template.");
      return applyDemoDraft(payload);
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