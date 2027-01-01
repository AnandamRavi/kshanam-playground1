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
  const sheetTabs = ["Settings", "Story", "Events", "Groups", "Invitations", "Demo Sessions", "Guests"];

  function selectPage(page) {
    iframe.src = page.url;
    workspaceLabel.textContent = "Website preview · " + page.label;
    iframe.title = "Kshanam website preview — " + page.label;
    selectionTitle.textContent = page.label;
    selectionText.textContent = page.note;
    document.querySelectorAll("#website-options .option-button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.page === page.id));
    });
  }

  function showSheetTab(tab) {
    // Google Sheets requires a numeric gid, not a tab name in the range parameter.
    // Embed the whole workbook so its native sheet tabs remain available.
    iframe.src = spreadsheetUrl;
    iframe.title = "Kshanam Demo Data spreadsheet — " + tab + " tab";
    workspaceLabel.textContent = "Google Sheets · " + tab;
    selectionTitle.textContent = tab;
    selectionText.textContent = "The complete Kshanam Demo Data workbook is embedded in view-only mode. Use its native tabs along the bottom to switch sheets.";
    document.querySelectorAll("#sheet-options .option-button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.sheet === tab));
    });
  }

  function setMode(mode) {
    const isWebsite = mode === "website";
    modeTabs.forEach(button => button.setAttribute("aria-selected", String(button.dataset.mode === mode)));
    websiteOptions.style.display = isWebsite ? "grid" : "none";
    sheetOptions.style.display = isWebsite ? "none" : "grid";
    document.getElementById("control-heading").textContent = isWebsite ? "Website pages" : "Google Sheets tabs";
    document.getElementById("control-description").textContent = isWebsite
      ? "Choose a page to explore it in the guest-facing website."
      : "The complete workbook is shown on the left. Use the native sheet tabs inside it to switch tabs.";
    if (isWebsite) selectPage(websitePages[0]);
    else showSheetTab(sheetTabs[0]);
  }

  websiteOptions.addEventListener("click", event => {
    const button = event.target.closest("[data-page]");
    if (!button) return;
    const page = websitePages.find(item => item.id === button.dataset.page);
    if (page) selectPage(page);
  });
  sheetOptions.addEventListener("click", event => {
    const button = event.target.closest("[data-sheet]");
    if (button) showSheetTab(button.dataset.sheet);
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
  sheetTabs.forEach(tab => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option-button";
    button.dataset.sheet = tab;
    button.setAttribute("aria-pressed", "false");
    button.textContent = tab;
    sheetOptions.appendChild(button);
  });

  selectPage(websitePages[0]);
})();