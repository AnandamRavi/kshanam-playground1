(function () {
  const iframe = document.getElementById("site-workspace");
  const sheetPlaceholder = document.getElementById("sheet-placeholder");
  const workspaceLabel = document.getElementById("workspace-label");
  const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));
  const websiteOptions = document.getElementById("website-options");
  const sheetOptions = document.getElementById("sheet-options");
  const selectionTitle = document.getElementById("selection-title");
  const selectionText = document.getElementById("selection-text");
  const websitePages = [
    { id: "home", label: "Home page", url: "guest-home.html", note: "The complete guest-facing homepage, including its own navigation and scrolling." },
    { id: "story", label: "Our Story", url: "our-story.html", note: "The Our Story page, displayed in the workspace." },
    { id: "events", label: "Events", url: "guest-home.html#events", note: "The Events section of the guest-facing homepage." },
    { id: "invite", label: "Invite Builder", url: "invite-preview.html", note: "The invitation preview uses the demo events and settings. The invitation editing controls will be brought into this panel next." }
  ];
  const sheetTabs = ["Settings", "Story", "Events", "Groups", "Guests", "Invitations"];
  function selectPage(page) {
    iframe.src = page.url;
    iframe.style.display = "block";
    sheetPlaceholder.style.display = "none";
    workspaceLabel.textContent = "Website preview · " + page.label;
    selectionTitle.textContent = page.label;
    selectionText.textContent = page.note;
    document.querySelectorAll("#website-options .option-button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.page === page.id));
    });
  }
  function showSheetTab(tab) {
    iframe.style.display = "none";
    sheetPlaceholder.style.display = "flex";
    workspaceLabel.textContent = "Google Sheets · " + tab;
    selectionTitle.textContent = tab;
    selectionText.textContent = "This will open the " + tab + " tab of the actual Kshanam Demo Data spreadsheet here. The demo spreadsheet's own link is needed to connect this view.";
    sheetPlaceholder.querySelector("h3").textContent = tab + " tab";
    sheetPlaceholder.querySelector("p").textContent = "The live demo spreadsheet will appear here once its sharing link is connected. No original wedding data is displayed in this workspace.";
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
      : "Choose a spreadsheet tab to explore how wedding information is organised.";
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