/* ==========================================================
   Event site logic
   No build step, no server — everything happens in the
   visitor's browser: fetch the published sheets, find the
   guest (or register a new group member), and show only the
   events tagged for them.
   ========================================================== */

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function normalize(str) {
  return (str || "").toString().trim().toLowerCase();
}

async function fetchCsv(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load sheet: " + res.status);
  const text = await res.text();
  const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
  return parsed.data;
}

function splitEventIds(raw) {
  return (raw || "")
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeEventCombo(raw) {
  return splitEventIds(raw)
    .map((s) => s.toLowerCase())
    .sort()
    .join("|");
}

function resolveInvitationUrls(raw) {
  const url = (raw || "").trim();
  if (!url) return null;
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match) {
    const id = match[1];
    return {
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      openUrl: `https://drive.google.com/file/d/${id}/view`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
    };
  }
  return { embedUrl: url, openUrl: url, downloadUrl: url };
}

// For the Events tab's EmbedURL: turns a normal Google Drive file share
// link into Drive's embeddable /preview form (needed for PDFs, images,
// videos in Drive). Any other link (Storyline/Vercel, etc.) is untouched.
function resolveEmbedUrl(raw) {
  const url = (raw || "").trim();
  if (!url) return "";
  // Keep copied game experiences inside the playground rather than sending
  // visitors back to the original wedding website.
  const originalSitePrefix = "https://anandamravi.github.io/Kshanam/";
  if (url.startsWith(originalSitePrefix)) return url.slice(originalSitePrefix.length);
  const match = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match) return `https://drive.google.com/file/d/${match[1]}/preview`;
  return url;
}

function renderInvitation(invitationUrl, credit) {
  const container = document.getElementById("invitation-embed");
  if (!container) return;
  const urls = resolveInvitationUrls(invitationUrl);
  if (!urls) {
    container.style.display = "none";
    return;
  }
  container.innerHTML = `
    <iframe class="invitation-frame" src="${urls.embedUrl}" loading="lazy"></iframe>
    ${(credit || "").trim() ? `<p class="invitation-credit">${escCredit(credit.trim())}</p>` : ""}
    <div class="invitation-actions">
      <a class="invitation-link invitation-download" href="${urls.downloadUrl}" download>Download invitation</a>
      <a class="invitation-link" href="${urls.openUrl}" target="_blank" rel="noopener">Open full invitation</a>
    </div>
  `;
  container.style.display = "block";
}

function formatDate(raw) {
  if (!raw) return "";
  const d = new Date(raw);
  if (isNaN(d)) return raw;
  return d.toLocaleDateString(undefined, {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

function formatEventTime(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  // Google Sheets can return time-only cells as dates based on 30 Dec 1899.
  if (/^1899-12-30T/i.test(value)) {
    const date = new Date(value);
    if (!isNaN(date)) return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  return value;
}

function capitalize(s) {
  s = (s || "").trim();
  return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "";
}

function generateCode(firstName, lastName, existingCodes) {
  const base = (capitalize(firstName) + capitalize(lastName)).replace(/[^a-zA-Z]/g, "") || "Guest";
  const codes = existingCodes || new Set();
  let code = base;
  let n = 2;
  while (codes.has(code.toLowerCase())) {
    code = base + n;
    n++;
  }
  return code;
}

function renderEvents(events) {
  const container = document.getElementById("events");
  const empty = document.getElementById("empty-state");

  if (!events.length) {
    empty.style.display = "block";
    return;
  }

  container.innerHTML = events
    .map((ev) => {
      const dateLine = [formatDate(ev.Date), formatEventTime(ev.Time)].filter(Boolean).join(" · ");
      const imageUrl = resolveImageUrl(ev.ImageURL);
      const embedUrl = resolveEmbedUrl(ev.EmbedURL);

      const media = imageUrl
        ? `<img class="event-media" src="${imageUrl}" alt="${ev.Name || ""}" loading="lazy" onerror="this.style.display='none'">`
        : "";
      const mediaCredit = imageUrl && ev.ImageCredit
        ? `<p class="event-credit">${escCredit(ev.ImageCredit)}</p>`
        : "";

      const embed = embedUrl
        ? `<div class="embed-wrap">
             <iframe class="event-embed" src="${embedUrl}" allow="fullscreen" loading="lazy"></iframe>
           </div>
           ${ev.EmbedCredit ? `<p class="event-credit">${escCredit(ev.EmbedCredit)}</p>` : ""}
           <button type="button" class="embed-fullscreen-btn" data-embed-fullscreen>View fullscreen</button>`
        : "";

      return `
        <div class="event">
          ${dateLine ? `<p class="event-date">${dateLine}</p>` : ""}
          <h3>${ev.Name || "Untitled event"}</h3>
          ${ev.Location ? `<p class="location${ev.Attire ? " has-attire" : ""}">${ev.Location}</p>` : ""}
          ${ev.Attire ? `<p class="attire"><strong>Attire:</strong> ${escCredit(ev.Attire)}</p>` : ""}
          ${ev.Description ? `<p class="description">${ev.Description}</p>` : ""}
          ${media}
          ${mediaCredit}
          ${embed}
        </div>
      `;
    })
    .join("");

  container.style.display = "block";
  attachFullscreenButtons();

  // The Events control opens this page at #events. Rendering happens after
  // the demo data loads, so repeat the scroll once the event cards exist.
  if (window.location.hash === "#events") {
    window.requestAnimationFrame(() => container.scrollIntoView({ behavior: "auto", block: "start" }));
  }
}

function escCredit(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function attachFullscreenButtons() {
  const canFs = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  document.querySelectorAll("[data-embed-fullscreen]").forEach((btn) => {
    if (!canFs) btn.textContent = "Open full screen in new tab";
    btn.addEventListener("click", () => {
      const iframe = btn.closest(".event").querySelector("iframe.event-embed");
      if (!iframe) return;
      if (canFs && iframe.requestFullscreen) iframe.requestFullscreen();
      else if (canFs && iframe.webkitRequestFullscreen) iframe.webkitRequestFullscreen();
      else window.open(iframe.src, "_blank", "noopener");
    });
  });
}

let CURRENT_GUEST = null; // { code, name, isNew, groupName, firstName, lastName }
let GROUPS_DATA = [];

async function populateGroupDropdown() {
  const select = document.getElementById("group-select");
  if (!select) return;
  try {
    GROUPS_DATA = await fetchDemoTab("groups");
    const options = GROUPS_DATA
      .filter((g) => g.GroupName)
      .map((g) => `<option value="${g.GroupName}" data-has-code="${window.groupHasCode(g)}">${g.GroupName}</option>`)
      .join("");
    select.innerHTML = `<option value="" disabled selected>Choose a group</option>${options}`;
  } catch (err) {
    console.error("Could not load Groups sheet:", err);
  }
}

// Called by register.js after a visitor submits the public playground sign-up form.
window.onGroupAccessGranted = async function (info) {
  const allEvents = await fetchDemoTab("events");
  const group = GROUPS_DATA.find((g) => normalize(g.GroupName) === normalize(info.groupName));
  const invitedIds = splitEventIds(group ? group.Events : "").map(normalize);
  const guestEvents = allEvents
    .filter((ev) => invitedIds.includes(normalize(ev.ID)))
    .sort((a, b) => new Date(a.Date) - new Date(b.Date));

  CURRENT_GUEST = {
    code: info.code,
    name: `${info.firstName} ${info.lastName}`,
    isNew: true,
    groupName: info.groupName,
    firstName: info.firstName,
    lastName: info.lastName,
  };
  await showIdentified(guestEvents);
};

async function showIdentified(guestEvents) {
  document.getElementById("lookup").style.display = "none";
  document.getElementById("empty-state").style.display = guestEvents.length ? "none" : "block";

  const settings = await loadSettings();
  const greetingEl = document.getElementById("greeting");
  const greetingText = (settings.GreetingTemplate || "Welcome, {name}.").replace(
    "{name}", CURRENT_GUEST.name || "there"
  );
  document.getElementById("greeting-text").textContent = greetingText;
  greetingEl.style.display = "block";

  const rsvpCta = document.getElementById("rsvp-cta");
  if (rsvpCta) {
    if (CURRENT_GUEST.isNew) {
      // Joined with a group code but not approved yet: carry their details across.
      const params = new URLSearchParams({
        mode: "group",
        group: CURRENT_GUEST.groupName,
        first: CURRENT_GUEST.firstName,
        last: CURRENT_GUEST.lastName,
        code: CURRENT_GUEST.code,
      });
      rsvpCta.href = `rsvp.html?${params.toString()}`;
    } else {
      rsvpCta.href = `rsvp.html?g=${encodeURIComponent(CURRENT_GUEST.code)}`;
    }
  }

  let invitations = [];
  try {
    invitations = await fetchDemoTab("invitations");
  } catch (err) { console.error(err); }
  const comboKey = normalizeEventCombo(guestEvents.map((e) => e.ID).join(";"));
  const match = invitations.find((inv) => normalizeEventCombo(inv.Events) === comboKey);
  // InviteMode (Settings tab): "generated" (default) builds the invitation from the
  // sheet; "auto" uses a PDF from the Invitations tab when one matches, otherwise
  // generates; "pdf" keeps the old PDF-only behaviour.
  const inviteMode = String(settings.InviteMode || "generated").trim().toLowerCase();
  const pdfUrl = match ? (match.InvitationURL || "").trim() : "";
  let generated = false;
  if (window.renderGeneratedInvite && !(pdfUrl && (inviteMode === "pdf" || inviteMode === "auto"))) {
    try {
      generated = await window.renderGeneratedInvite({
        container: document.getElementById("invitation-embed"),
        events: guestEvents,
        settings,
      });
    } catch (err) { console.error("Generated invitation failed:", err); }
  }
  if (!generated) renderInvitation(pdfUrl, match ? match.InvitationCredit : "");

  renderEvents(guestEvents);
  setupGreetingBar();
}

/* A slim copy of the greeting + RSVP button that slides down from the top
   once the full greeting has scrolled out of view, so the RSVP button is
   always one tap away while a guest reads through the events. */
function setupGreetingBar() {
  const greeting = document.getElementById("greeting");
  const text = document.getElementById("greeting-text");
  const cta = document.getElementById("rsvp-cta");
  if (!greeting || !text || !cta) return;

  let bar = document.getElementById("greeting-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "greeting-bar";
    bar.className = "greeting-bar";
    bar.innerHTML = '<p class="greeting-bar-text"></p><a class="btn" href="rsvp.html"></a>';
    document.body.appendChild(bar);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        const e = entries[entries.length - 1];
        // Show only once the greeting has gone off the TOP of the screen
        // (not while it is still waiting below the cover image).
        bar.classList.toggle("is-visible", !e.isIntersecting && e.boundingClientRect.bottom < 0);
      }).observe(greeting);
    }
  }
  bar.querySelector(".greeting-bar-text").textContent = text.textContent;
  const link = bar.querySelector("a");
  link.href = cta.href;
  link.textContent = cta.textContent;
}

async function showGuest(code) {
  // The homepage does not include the old manual code-entry form, so create
  // its error message target when the guest-preview URL supplies a code.
  let errorEl = document.getElementById("lookup-error");
  if (!errorEl) {
    errorEl = document.createElement("p");
    errorEl.id = "lookup-error";
    errorEl.setAttribute("role", "alert");
    errorEl.style.cssText = "display:none;color:#8b2525;text-align:center;margin:16px auto;max-width:680px;";
    const page = document.querySelector(".wrap") || document.body;
    page.insertBefore(errorEl, page.firstChild);
  }
  errorEl.style.display = "none";
  errorEl.textContent = "";

  let guests, events, invitations;
  try {
    [guests, events, invitations] = await Promise.all([
      fetchDemoTab("guests"),
      fetchDemoTab("events"),
      fetchDemoTab("invitations"),
    ]);
  } catch (err) {
    errorEl.textContent = "We're having trouble loading the guest list right now — please try again shortly.";
    errorEl.style.display = "block";
    console.error(err);
    return;
  }

  const guest = guests.find((g) => normalize(g.Code) === normalize(code));
  if (!guest) {
    errorEl.textContent = "We couldn't find that code — please double check it, or check with your host if you registered as part of a group recently.";
    errorEl.style.display = "block";
    return;
  }

  CURRENT_GUEST = { code: guest.Code, name: guest.Name, isNew: false, groupName: "", firstName: "", lastName: "" };

  const invitedIds = splitEventIds(guest.Events).map(normalize);
  const guestEvents = events
    .filter((ev) => invitedIds.includes(normalize(ev.ID)))
    .sort((a, b) => new Date(a.Date) - new Date(b.Date));

  const url = new URL(window.location);
  url.searchParams.set("g", code);
  window.history.replaceState({}, "", url);

  await showIdentified(guestEvents);
}

async function applyCoverImage(settings) {
  const cover = document.getElementById("hero-split-image");
  const url = resolveImageUrl(settings.CoverImage);
  if (cover && url) cover.style.backgroundImage = `url("${url}")`;

  const credit = document.getElementById("cover-credit");
  const creditText = (settings.CoverImageCredit || "").trim();
  if (credit && url && creditText) {
    credit.textContent = creditText;
    credit.hidden = false;
  }
}

function startCountdown(settings) {
  const targetStr = (settings.CountdownTarget || "").trim();
  const els = {
    days: document.getElementById("cd-days"),
    hours: document.getElementById("cd-hours"),
    mins: document.getElementById("cd-mins"),
    secs: document.getElementById("cd-secs"),
  };
  if (!targetStr || !els.days) return;

  const target = new Date(targetStr).getTime();
  if (isNaN(target)) return;

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      els.days.textContent = "0"; els.hours.textContent = "0";
      els.mins.textContent = "0"; els.secs.textContent = "0";
      clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    els.days.textContent = Math.floor(s / 86400);
    els.hours.textContent = Math.floor((s % 86400) / 3600);
    els.mins.textContent = Math.floor((s % 3600) / 60);
    els.secs.textContent = s % 60;
  }
  tick();
  const timer = setInterval(tick, 1000);
}

async function loadRsvpQuestions() {
  if (!CONFIG.RSVP_QUESTIONS_CSV_URL || CONFIG.RSVP_QUESTIONS_CSV_URL.startsWith("PASTE_")) return {};
  try {
    const data = await fetchCsv(CONFIG.RSVP_QUESTIONS_CSV_URL);
    const map = {};
    data.forEach((row) => { if (row.Key) map[row.Key.trim()] = (row.Value || "").trim(); });
    return map;
  } catch (err) {
    console.error("Could not load RSVP Questions sheet:", err);
    return {};
  }
}

function applyRsvpQuestionText(q) {
  const setText = (id, key, fallback) => {
    const el = document.getElementById(id);
    if (el) el.textContent = q[key] || fallback;
  };
  setText("group-name-label", "GroupNameLabel", "Which group are you part of?");
  setText("first-name-label", "FirstNameLabel", "First name");
  setText("last-name-label", "LastNameLabel", "Last name");
}

async function init() {
  const settings = await loadSettings();
  applyCoverImage(settings);
  startCountdown(settings);


  loadRsvpQuestions().then(applyRsvpQuestionText);

  // Public playground visitors are exploring the site, not accessing a
  // personal invitation. With no guest code, show every demo event and its
  // associated description/game. Explicit guest codes still use normal
  // invitation-based filtering for testing.
  const codeFromUrl = getParam("g");
  if (codeFromUrl) {
    await showGuest(codeFromUrl);
  } else {
    try {
      const events = await fetchDemoTab("events");
      events.sort((a, b) => new Date(a.Date) - new Date(b.Date));
      renderEvents(events);
      const rsvpCta = document.getElementById("rsvp-cta");
      if (rsvpCta) rsvpCta.style.display = "none";
    } catch (err) {
      console.error("Could not load the public demo events:", err);
      document.getElementById("empty-state").style.display = "block";
    }
  }
}

document.addEventListener("DOMContentLoaded", init);
