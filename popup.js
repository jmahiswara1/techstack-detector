document.addEventListener("DOMContentLoaded", () => {
  const loadingState = document.getElementById("loadingState");
  const emptyState = document.getElementById("emptyState");
  const resultsList = document.getElementById("resultsList");
  const domainText = document.getElementById("domainText");
  const rescanBtn = document.getElementById("rescanBtn");
  const exportBtn = document.getElementById("exportBtn");
  const exportMenu = document.getElementById("exportMenu");
  const exportJSON = document.getElementById("exportJSON");
  const exportText = document.getElementById("exportText");
  const toast = document.getElementById("toast");

  let currentData = null;

  function init() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        try {
          const url = new URL(tabs[0].url);
          domainText.textContent = url.hostname;
        } catch (e) {
          domainText.textContent = tabs[0].url || "Unknown";
        }
      }
    });

    chrome.runtime.sendMessage({ type: "GET_RESULTS" }, (data) => {
      loadingState.style.display = "none";
      if (data && data.techs && data.techs.length > 0) {
        currentData = data;
        renderResults(data.techs);
      } else {
        emptyState.style.display = "flex";
      }
    });
  }

  function renderResults(techs) {
    resultsList.style.display = "block";
    resultsList.innerHTML = "";

    const groups = {};
    for (const tech of techs) {
      if (!groups[tech.category]) {
        groups[tech.category] = [];
      }
      groups[tech.category].push(tech);
    }

    const categoryOrder = [
      "JS Framework", "JS Library", "CSS Framework",
      "CMS", "Analytics", "Build Tool", "Server", "Security"
    ];

    const sortedCategories = Object.keys(groups).sort((a, b) => {
      const ia = categoryOrder.indexOf(a);
      const ib = categoryOrder.indexOf(b);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    let delay = 0;
    for (const category of sortedCategories) {
      const categoryTechs = groups[category];
      const group = document.createElement("div");
      group.className = "category-group";
      group.style.animationDelay = `${delay}ms`;
      delay += 80;

      const header = document.createElement("div");
      header.className = "category-header";

      const chip = document.createElement("span");
      chip.className = "category-chip";
      chip.setAttribute("data-category", category);
      chip.textContent = category;

      const count = document.createElement("span");
      count.className = "category-count";
      count.textContent = `${categoryTechs.length} found`;

      header.appendChild(chip);
      header.appendChild(count);
      group.appendChild(header);

      for (const tech of categoryTechs) {
        const card = document.createElement("a");
        card.className = "tech-card";
        card.href = tech.website;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.title = `Visit ${tech.name}`;

        const icon = document.createElement("span");
        icon.className = "tech-icon";
        icon.textContent = tech.icon || "🔧";

        const info = document.createElement("div");
        info.className = "tech-info";

        const name = document.createElement("div");
        name.className = "tech-name";
        name.textContent = tech.name;

        const method = document.createElement("div");
        method.className = "tech-method";
        method.textContent = `Detected via ${tech.method}`;

        info.appendChild(name);
        info.appendChild(method);

        const badge = document.createElement("span");
        badge.className = "confidence-badge";
        if (tech.confidence >= 80) {
          badge.classList.add("confidence-high");
          badge.textContent = "High";
        } else if (tech.confidence >= 50) {
          badge.classList.add("confidence-medium");
          badge.textContent = "Med";
        } else {
          badge.classList.add("confidence-low");
          badge.textContent = "Low";
        }

        card.appendChild(icon);
        card.appendChild(info);
        card.appendChild(badge);
        group.appendChild(card);
      }

      resultsList.appendChild(group);
    }
  }

  rescanBtn.addEventListener("click", () => {
    rescanBtn.classList.add("spinning");
    loadingState.style.display = "flex";
    emptyState.style.display = "none";
    resultsList.style.display = "none";
    resultsList.innerHTML = "";
    currentData = null;

    chrome.runtime.sendMessage({ type: "RESCAN" }, () => {
      setTimeout(() => {
        chrome.runtime.sendMessage({ type: "GET_RESULTS" }, (data) => {
          rescanBtn.classList.remove("spinning");
          loadingState.style.display = "none";
          if (data && data.techs && data.techs.length > 0) {
            currentData = data;
            renderResults(data.techs);
          } else {
            emptyState.style.display = "flex";
          }
        });
      }, 3500);
    });
  });

  exportBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    exportMenu.style.display = exportMenu.style.display === "none" ? "block" : "none";
  });

  document.addEventListener("click", () => {
    exportMenu.style.display = "none";
  });

  exportJSON.addEventListener("click", () => {
    if (!currentData || !currentData.techs) return;
    const jsonData = {
      url: currentData.url,
      domain: currentData.domain,
      scannedAt: new Date().toISOString(),
      technologies: currentData.techs.map((t) => ({
        name: t.name,
        category: t.category,
        confidence: t.confidence,
        method: t.method,
      })),
    };
    navigator.clipboard.writeText(JSON.stringify(jsonData, null, 2));
    showToast("Copied as JSON!");
    exportMenu.style.display = "none";
  });

  exportText.addEventListener("click", () => {
    if (!currentData || !currentData.techs) return;
    let text = `Tech Stack - ${currentData.domain}\n`;
    text += `Scanned: ${new Date().toLocaleString()}\n`;
    text += "─".repeat(40) + "\n\n";

    const groups = {};
    for (const t of currentData.techs) {
      if (!groups[t.category]) groups[t.category] = [];
      groups[t.category].push(t);
    }

    for (const [cat, techs] of Object.entries(groups)) {
      text += `[${cat}]\n`;
      for (const t of techs) {
        const conf = t.confidence >= 80 ? "HIGH" : t.confidence >= 50 ? "MED" : "LOW";
        text += `  • ${t.name} (${conf})\n`;
      }
      text += "\n";
    }

    navigator.clipboard.writeText(text);
    showToast("Copied as text!");
    exportMenu.style.display = "none";
  });

  function showToast(message) {
    toast.textContent = message;
    toast.style.display = "block";
    setTimeout(() => {
      toast.style.display = "none";
    }, 2000);
  }

  init();
});
