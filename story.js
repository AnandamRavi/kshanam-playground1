async function loadStory() {
  const container = document.getElementById("story-content");
  try {
    const data = await fetchDemoTab("story");

    const rows = data
      .filter((r) => r.Heading || r.Text)
      .sort((a, b) => (parseFloat(a.Order) || 0) - (parseFloat(b.Order) || 0));

    container.innerHTML = rows
      .map((r) => {
        const paragraphs = (r.Text || "")
          .split(/\n\s*\n/)
          .filter(Boolean)
          .map((p) => `<p>${p.trim()}</p>`)
          .join("");
        const img = resolveImageUrl(r.ImageURL);
        const credit = img && (r.ImageCredit || "").trim()
          ? `<p class="image-credit">${String(r.ImageCredit).trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`
          : "";
        return `
          ${r.Heading ? `<h2>${r.Heading}</h2>` : ""}
          ${img ? `<img src="${img}" alt="${r.Heading || ""}" loading="lazy" onerror="this.style.display='none'">` : ""}
          ${credit}
          ${paragraphs}
        `;
      })
      .join("");
  } catch (err) {
    container.innerHTML = "<p>Couldn't load your story right now.</p>";
    console.error(err);
  }
}

document.addEventListener("DOMContentLoaded", loadStory);
