(function () {
  const iframe = document.getElementById("site-workspace");
  const workspaceLabel = document.getElementById("workspace-label");
  const previewToolbar = document.getElementById("preview-toolbar");
  const previewModeButtons = Array.from(document.querySelectorAll("[data-preview-mode]"));
  const guestPicker = document.getElementById("guest-preview-picker");
  const guestSelect = document.getElementById("sample-guest-select");
  const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));
  const websiteOptions = document.getElementById("website-options");
  const sheetOptions = document.getElementById("sheet-options");
  const selectionTitle = document.getElementById("selection-title");
  const selectionText = document.getElementById("selection-text");
  const editor = document.getElementById("editor-area");
  const status = document.getElementById("editor-status");
  const PREVIEW_KEY = "kshanam.playground.previewDraft.v1";
  const spreadsheetId = "1tx3NkoikAJuu4H5fxrZONJ8bVdv8RJhUdVVWfaN5T6o";
  const spreadsheetUrl = "https://docs.google.com/spreadsheets/d/" + spreadsheetId + "/edit?rm=minimal&embedded=true";
  const websitePages = [
    { id: "home", label: "Home page", url: "guest-home.html", note: "Edit the homepage's key text, cover image and celebration details." },
    { id: "story", label: "Our Story", url: "our-story.html", note: "Edit the story sections, images and supporting text." },
    { id: "events", label: "Events", url: "guest-home.html", note: "Edit the sample event details shown on the guest website." },
    { id: "invite", label: "Invite Builder", url: "invite-builder.html", note: "Choose an invitation style and personalise the key text elements." }
  ];
  let template, saved = null, draft = null, currentPage = websitePages[0];
  let previewMode = "public";
  let sampleGuests = [];

  const clone = value => JSON.parse(JSON.stringify(value));
  function rows(table) {
    if (!Array.isArray(table) || !table.length) return [];
    const headers = table[0].map(v => String(v || "").trim());
    return table.slice(1).filter(row => Array.isArray(row) && row.some(v => String(v || "").trim()))
      .map(row => Object.fromEntries(headers.map((h, n) => [h, row[n] == null ? "" : String(row[n])])));
  }
  function settingsObject(table) {
    const out = {};
    rows(table).forEach(row => { if (row.Key) out[row.Key] = row.Value || ""; });
    return out;
  }
  function initialise(templateData, sessionData) {
    template = templateData;
    sampleGuests = rows(templateData.guests);
    populateSampleGuests();
    const basePage = { settings: settingsObject(templateData.settings), story: rows(templateData.story) };
    const baseSheets = { events: rows(templateData.events) };
    saved = {
      pageContent: Object.assign(basePage, sessionData.pageContent || {}),
      sheetData: Object.assign(baseSheets, sessionData.sheetData || {}),
      inviteDesign: sessionData.inviteDesign || {}
    };
    draft = clone(saved);
    persistPreview();
  }
  function populateSampleGuests() {
    if (!guestSelect) return;
    guestSelect.innerHTML = '<option value="">Choose a sample guest</option>';
    sampleGuests.filter(guest => guest.Code && guest.Name).forEach(guest => {
      const option = document.createElement("option");
      option.value = guest.Code;
      option.textContent = guest.Name;
      guestSelect.appendChild(option);
    });
    guestSelect.disabled = sampleGuests.filter(guest => guest.Code && guest.Name).length === 0;
  }
  function setPreviewMode(mode) {
    previewMode = mode;
    previewModeButtons.forEach(button => {
      const active = button.dataset.previewMode === mode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (guestPicker) guestPicker.hidden = mode !== "guest";
    if (mode === "public") {
      if (guestSelect) guestSelect.value = "";
      if (currentPage && currentPage.id !== "home") selectPage(websitePages[0]);
      else loadPreviewUrl("guest-home.html");
    } else {
      selectPage(websitePages[0]);
      if (guestSelect && guestSelect.value) loadPreviewUrl("guest-home.html?g=" + encodeURIComponent(guestSelect.value));
    }
  }
  function loadPreviewUrl(url) {
    const separator = url.includes("?") ? "&" : "?";
    iframe.src = url + separator + "preview=" + Date.now();
    iframe.title = previewMode === "guest" ? "Kshanam guest-specific test view" : "Kshanam public website preview";
    workspaceLabel.textContent = previewMode === "guest" ? "Website preview · Guest test view" : "Website preview · Public view";
  }
  if (previewModeButtons.length) {
    previewModeButtons.forEach(button => button.addEventListener("click", () => setPreviewMode(button.dataset.previewMode)));
  }
  if (guestSelect) {
    guestSelect.addEventListener("change", () => {
      if (guestSelect.value) {
        if (previewMode !== "guest") setPreviewMode("guest");
        loadPreviewUrl("guest-home.html?g=" + encodeURIComponent(guestSelect.value));
      }
    });
  }
  function persistPreview() {
    const preview = { pageContent: draft.pageContent, sheetData: draft.sheetData, inviteDesign: draft.inviteDesign };
    try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(preview)); } catch (e) {}
  }
  function refreshPreview() {
    persistPreview();
    if (!currentPage) return;
    const hashAt = currentPage.url.indexOf("#");
    const base = hashAt >= 0 ? currentPage.url.slice(0, hashAt) : currentPage.url;
    const hash = hashAt >= 0 ? currentPage.url.slice(hashAt) : "";
    const page = Object.assign({}, currentPage, { url: base + hash });
    const previewUrl = pagePreviewUrl(page);
    iframe.src = previewUrl + (previewUrl.includes("?") ? "&" : "?") + "preview=" + Date.now();
  }
  function setStatus(message, isError) {
    status.textContent = message || "";
    status.classList.toggle("is-error", !!isError);
  }
  function field(label, value, onChange, multiline) {
    const wrap = document.createElement("label");
    wrap.className = "editor-field";
    const title = document.createElement("span");
    title.textContent = label;
    const input = multiline ? document.createElement("textarea") : document.createElement("input");
    if (multiline) input.rows = 3; else input.type = "text";
    input.value = value == null ? "" : value;
    input.addEventListener("input", () => { onChange(input.value); setStatus("Unsaved changes"); });
    wrap.append(title, input);
    return wrap;
  }
  function addField(container, label, value, change, multiline) {
    container.appendChild(field(label, value, change, multiline));
  }
  function addSelect(container, label, value, options, change) {
    const wrap = document.createElement("label");
    wrap.className = "editor-field";
    const title = document.createElement("span");
    title.textContent = label;
    const select = document.createElement("select");
    options.forEach(option => {
      const item = document.createElement("option");
      item.value = option.value;
      item.textContent = option.label;
      select.appendChild(item);
    });
    select.value = value || options[0].value;
    select.addEventListener("change", () => { change(select.value); setStatus("Unsaved changes"); });
    wrap.append(title, select);
    container.appendChild(wrap);
  }
  function addNumberField(container, label, value, min, max, change) {
    const wrap = document.createElement("label");
    wrap.className = "editor-field";
    const title = document.createElement("span");
    title.textContent = label + " (px)";
    const input = document.createElement("input");
    input.type = "number";
    input.min = String(min);
    input.max = String(max);
    input.step = "1";
    input.value = value || "";
    input.placeholder = "Default";
    input.addEventListener("input", () => {
      const number = input.value === "" ? "" : Math.min(max, Math.max(min, Number(input.value)));
      change(number);
      setStatus("Unsaved changes");
    });
    wrap.append(title, input);
    container.appendChild(wrap);
  }
  function renderEditor() {
    editor.innerHTML = "";
    const heading = document.createElement("h4");
    heading.className = "editor-section-title";
    heading.textContent = "Edit " + currentPage.label;
    const intro = document.createElement("p");
    intro.className = "editor-section-intro";
    intro.textContent = "Make your changes here, then choose Save & apply to update the preview.";
    editor.append(heading, intro);
    const form = document.createElement("div");
    form.className = "editor-fields";
    if (currentPage.id === "home") {
      const keys = [
        ["HeroEyebrow","Introductory line"],["HeroTitle","Main heading"],["CoverImage","Cover image URL"],
        ["CoverImageCredit","Image credit"],["CountdownTarget","Countdown date and time"],["VenueDetails","Venue details"],["FooterText","Footer text"]
      ];
      keys.forEach(([key,label]) => addField(form,label,draft.pageContent.settings[key] || "",v => draft.pageContent.settings[key]=v));

      const styleHeading = document.createElement("h4");
      styleHeading.className = "editor-subheading";
      styleHeading.textContent = "Text styling";
      form.appendChild(styleHeading);
      const fonts = [
        { value: "Fraunces", label: "Elegant serif (Fraunces)" },
        { value: "Work Sans", label: "Clean sans-serif (Work Sans)" },
        { value: "Georgia", label: "Classic serif (Georgia)" },
        { value: "Arial", label: "Simple sans-serif (Arial)" }
      ];
      const settings = draft.pageContent.settings;
      addSelect(form, "Main heading font", settings.HeroTitleFont || "Fraunces", fonts, v => settings.HeroTitleFont = v);
      addNumberField(form, "Main heading size", settings.HeroTitleSize || 28, 20, 120, v => settings.HeroTitleSize = v);
      addSelect(form, "Introductory line font", settings.HeroEyebrowFont || "Fraunces", fonts, v => settings.HeroEyebrowFont = v);
      addNumberField(form, "Introductory line size", settings.HeroEyebrowSize, 12, 40, v => settings.HeroEyebrowSize = v);
    } else if (currentPage.id === "story") {
      draft.pageContent.story.forEach((item,index) => {
        const heading = document.createElement("h4");
        heading.className = "editor-subheading";
        heading.textContent = "Story section " + (index + 1);
        form.appendChild(heading);
        ["Heading","Text","ImageURL","ImageCredit"].forEach(key => addField(form,key,item[key] || "",v => item[key]=v,key==="Text"));
      });
    } else if (currentPage.id === "events") {
      draft.sheetData.events.forEach((item,index) => {
        const heading = document.createElement("h4");
        heading.className = "editor-subheading";
        heading.textContent = (item.Name || "Event") + " · Event " + (index + 1);
        form.appendChild(heading);
        [["Name","Event name"],["Date","Date"],["Time","Time"],["Location","Location"],["Attire","Attire"],["Description","Description"],["ImageURL","Image URL"]]
          .forEach(([key,label]) => addField(form,label,item[key] || "",v => item[key]=v,key==="Description"));
        addField(form, "Embed URL (game, presentation, PDF or other content)", item.EmbedURL || "", value => item.EmbedURL = value);
        const mediaHint = document.createElement("p");
        mediaHint.className = "editor-hint";
        mediaHint.textContent = "Use Image URL for a standalone image. Use Embed URL for a game, PowerPoint, PDF or other embeddable page. Paste the direct URL or the provider's embed URL, not the full iframe code. Some websites block embedding; those links may need to be opened separately.";
        form.appendChild(mediaHint);
        addField(form, "Media credit", item.EmbedCredit || "", value => item.EmbedCredit = value);
      });
    } else if (currentPage.id === "invite") {
      const note = document.createElement("p");
      note.className = "editor-hint";
      note.textContent = "The invitation builder is open in the preview area. Choose a design there, then adjust the font, size and colour of the main text elements. Save your invitation from within the builder.";
      form.appendChild(note);
    }
    editor.appendChild(form);
    if (currentPage.id === "invite") {
      if (status.textContent !== "Saved and applied to your private demo.") setStatus("");
      return;
    }
    const actions = document.createElement("div");
    actions.className = "editor-actions";
    const save = document.createElement("button");
    save.type = "button"; save.className = "editor-save"; save.textContent = "Save & apply";
    save.addEventListener("click", saveDraft);
    const discard = document.createElement("button");
    discard.type = "button"; discard.className = "editor-discard"; discard.textContent = "Discard";
    discard.addEventListener("click", discardDraft);
    actions.append(save,discard);
    editor.appendChild(actions);
    if (status.textContent !== "Saved and applied to your private demo.") setStatus("");
  }
  async function saveDraft() {
    const buttons = editor.querySelectorAll("button");
    buttons.forEach(b => b.disabled = true);
    setStatus("Saving your private demo…");
    try {
      await DEMO_SESSION.save("savePage", draft.pageContent);
      await DEMO_SESSION.save("saveSheets", draft.sheetData);
      await DEMO_SESSION.save("saveInvite", draft.inviteDesign);
      saved = clone(draft);
      refreshPreview();
      setStatus("Saved and applied to your private demo.");
    } catch (error) {
      setStatus(error.message || "Could not verify the save. Please try again.", true);
    } finally {
      buttons.forEach(b => b.disabled = false);
    }
  }
  function discardDraft() {
    draft = clone(saved);
    refreshPreview();
    renderEditor();
    setStatus("Changes discarded. Showing your last saved version.");
  }
  function pagePreviewUrl(page) {
    let url = page.url;
    // Keep the selected sample guest active when the control panel changes
    // between website sections. The Invite Builder is a separate authoring tool.
    if (previewMode === "guest" && guestSelect && guestSelect.value && page.id !== "invite") {
      url += (url.includes("?") ? "&" : "?") + "g=" + encodeURIComponent(guestSelect.value);
    }
    return url;
  }
  function selectPage(page, revealEditor = false) {
    currentPage = page;
    iframe.src = pagePreviewUrl(page);
    iframe.title = "Kshanam website preview — " + page.label;
    workspaceLabel.textContent = "Website preview · " + page.label;
    selectionTitle.textContent = page.label;
    selectionText.textContent = page.note;
    document.querySelectorAll("#website-options .option-button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.page === page.id)));
    renderEditor();
    if (revealEditor) {
      window.requestAnimationFrame(() => editor.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    }
  }
  function showWorkbook() {
    currentPage = null;
    iframe.src = spreadsheetUrl;
    iframe.title = "Kshanam Demo Data spreadsheet";
    workspaceLabel.textContent = "Google Sheets · Demo Data workbook";
    selectionTitle.textContent = "Demo Data workbook";
    selectionText.textContent = "The complete workbook is embedded on the left. Switch sheets using the spreadsheet's own tabs along the bottom; the workbook is view-only.";
    editor.innerHTML = "";
    setStatus("");
  }
  function setMode(mode) {
    const isWebsite = mode === "website";
    if (previewToolbar) previewToolbar.style.display = isWebsite ? "flex" : "none";
    modeTabs.forEach(button => button.setAttribute("aria-selected", String(button.dataset.mode === mode)));
    websiteOptions.style.display = isWebsite ? "grid" : "none";
    sheetOptions.style.display = "none";
    document.getElementById("control-heading").textContent = isWebsite ? "Website pages" : "Google Sheets";
    document.getElementById("control-description").textContent = isWebsite
      ? "Choose a page, then edit its sample content below."
      : "Explore the demo workbook in the workspace. Use its own tabs to switch sheets.";
    if (isWebsite) { setPreviewMode("public"); selectPage(websitePages[0]); } else showWorkbook();
  }
  websitePages.forEach(page => {
    const button = document.createElement("button");
    button.type = "button"; button.className = "option-button"; button.dataset.page = page.id;
    button.setAttribute("aria-pressed","false"); button.textContent = page.label;
    websiteOptions.appendChild(button);
  });
  websiteOptions.addEventListener("click", event => {
    const button = event.target.closest("[data-page]");
    if (button) { const page = websitePages.find(item => item.id === button.dataset.page); if (page) selectPage(page, true); }
  });
  modeTabs.forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));

  (async function start() {
    try {
      setStatus("Loading your private demo…");
      const [base, session] = await Promise.all([DEMO_SESSION.getTemplate(), DEMO_SESSION.getSession()]);
      initialise(base, session);
      selectPage(websitePages[0]);
      setStatus("Your private demo is ready.");
    } catch (error) {
      setStatus("The editor could not connect: " + (error.message || "Please refresh and try again."), true);
    }
  })();
})();