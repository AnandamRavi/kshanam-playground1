/* Private playground sessions. All writes go only to the demo Apps Script backend. */
window.DEMO_SESSION = (function () {
  const SESSION_KEY = "kshanam.playground.demoSession.v1";
  function jsonp(action, params) {
    return new Promise((resolve, reject) => {
      const callback = "__kshanamDemo_" + Date.now() + "_" + Math.random().toString(36).slice(2);
      const script = document.createElement("script");
      const query = new URLSearchParams(Object.assign({ action, callback, _: Date.now() }, params || {}));
      const timer = setTimeout(() => finish(new Error("The demo service did not respond. Please try again.")), 15000);
      function finish(error, data) {
        clearTimeout(timer);
        try { delete window[callback]; } catch (e) { window[callback] = undefined; }
        script.remove();
        if (error) reject(error); else resolve(data);
      }
      window[callback] = data => finish(null, data);
      script.onerror = () => finish(new Error("Could not connect to the demo service."));
      script.src = CONFIG.DEMO_BACKEND_URL + "?" + query.toString();
      document.head.appendChild(script);
    });
  }
  async function sessionId() {
    let id = "";
    try { id = localStorage.getItem(SESSION_KEY) || ""; } catch (e) {}
    if (id) return id;
    const result = await jsonp("createSession");
    if (!result || !result.success || !result.sessionId) throw new Error("Could not start your private demo session.");
    id = result.sessionId;
    try { localStorage.setItem(SESSION_KEY, id); } catch (e) {}
    return id;
  }
  async function getTemplate() {
    const result = await jsonp("template");
    if (!result || !result.success) throw new Error((result && result.error) || "Could not load demo settings.");
    return result;
  }
  async function getSession() {
    const id = await sessionId();
    const result = await jsonp("session", { sessionId: id });
    if (!result || !result.success) throw new Error((result && result.error) || "Could not load your saved demo.");
    return result;
  }
  async function save(action, content) {
    const id = await sessionId();
    await fetch(CONFIG.DEMO_BACKEND_URL, {
      method: "POST", mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, sessionId: id, content: content || {} })
    });
    // The POST response is opaque cross-origin. Confirm persistence by reading
    // the session back rather than treating request dispatch as a successful save.
    for (let attempt = 0; attempt < 6; attempt++) {
      await new Promise(resolve => setTimeout(resolve, attempt ? 1200 : 500));
      const saved = await getSession();
      const key = action === "savePage" ? "pageContent" : action === "saveInvite" ? "inviteDesign" : "sheetData";
      if (JSON.stringify(saved[key] || {}) === JSON.stringify(content || {})) return saved;
    }
    throw new Error("The save could not be verified. Please try again.");
  }
  return { getTemplate, getSession, save };
})();