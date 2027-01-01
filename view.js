(function () {
  const iframe = document.getElementById("site-workspace");
  const workspaceLabel = document.getElementById("workspace-label");
  const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));
  const websiteOptions = document.getElementById("website-options");
  const sheetOptions = document.getElementById("sheet-options");
  const selectionTitle = document.getElementById("selection-title");
  const selectionText = document.getElementById("selection-text");
  const spreadsheetId = "1tx3NkoikAJuu4H5fxrZONJ8bVdv8RJhUdVVWfaN5T6o";
  const spreadsheetUrl = "https://docs.google.com/spreadsheets/d/" + spreadsheetId + "/edit?rm=minimal&embedded=true";
  const websitePages = [
    { id: "home", label: "Home page", url: "guest-home.html", note: "The complete guest-facing homepage, including its own navigation and scrolling." },
    { id: "story", label: "Our Story", url: "our-story.html", note: "The Our Story page, displayed in the workspace." },
    { id: "events", label: "Events", url: "guest-home.html#events", note: "The Events section of the guest-facing homepage." },
    { id: "invite", label: "Invite Builder", url: "invite-preview.html", note: "Preview the invitation generated from the demo wedding information." }
  ];

  function selectPage(page) {
    iframe.src = page.url;
    iframe.title = "Kshanam website preview — " + page.label;
    workspaceLabel.textContent = "Website preview · " + page.label;
    selectionTitle.textContent = page.label;
    selectionText.textContent = page.note;
    document.querySelectorAll("#website-options .option-button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.page === page.id));
    });
  }

  function showWorkbook() {
    iframe.src = spreadsheetUrl;
    iframe.title = "Kshanam Demo Data spreadsheet";
    workspaceLabel.textContent = "Google Sheets · Demo Data workbook";
    selectionTitle.textContent = "Demo Data workbook";
    selectionText.textContent = "The complete workbook is embedded on the left. Switch sheets using the spreadsheet's own tabs along the bottom; the workbook is view-only.";
  }

  function setMode(mode) {
    const isWebsite = mode === "website";
    modeTabs.forEach(button => button.setAttribute("aria-selected", String(button.dataset.mode === mode)));
    websiteOptions.style.display = isWebsite ? "grid" : "none";
    // Sheet navigation stays inside Google Sheets. Do not duplicate its tabs
    // in this panel, where they could be confused with website controls.
    sheetOptions.style.display = "none";
    document.getElementById("control-heading").textContent = isWebsite ? "Website pages" : "Google Sheets";
    document.getElementById("control-description").textContent = isWebsite
      ? "Choose a page to explore it in the guest-facing website."
      : "Explore the demo workbook in the workspace. Use its own tabs to switch sheets.";
    if (isWebsite) selectPage(websitePages[0]);
    else showWorkbook();
  }

  websiteOptions.addEventListener("click", event => {
    const button = event.target.closest("[data-page]");
    if (!button) return;
    const page = websitePages.find(item => item.id === button.dataset.page);
    if (page) selectPage(page);
  });
  modeTabs.forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));

  websitePages.forEach(page => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option-button";
    button.dataset.page = page.id;
    button.setAttribute("aria-pressed", "false");
    button.textContent = page.label;
    websiteOptions.appendChild(button);
  });

  selectPage(websitePages[0]);
})();