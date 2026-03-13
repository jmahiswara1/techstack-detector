document.addEventListener("DOMContentLoaded", () => {
  const historyList = document.getElementById("historyList");
  const emptyState = document.getElementById("emptyState");
  const searchInput = document.getElementById("searchInput");
  const clearBtn = document.getElementById("clearBtn");
  const confirmDialog = document.getElementById("confirmDialog");
  const cancelClear = document.getElementById("cancelClear");
  const confirmClear = document.getElementById("confirmClear");

  let allHistory = [];

  function loadHistory() {
    chrome.runtime.sendMessage({ type: "GET_HISTORY" }, (history) => {
      allHistory = history || [];
      renderHistory(allHistory);
    });
  }

  function renderHistory(entries) {
    historyList.innerHTML = "";

    if (entries.length === 0) {
      emptyState.style.display = "flex";
      historyList.style.display = "none";
      return;
    }

    emptyState.style.display = "none";
    historyList.style.display = "flex";

    entries.forEach((entry, index) => {
      const el = document.createElement("div");
      el.className = "history-entry";
      el.style.animationDelay = `${index * 50}ms`;

      const timeStr = new Date(entry.timestamp).toLocaleString();

      let techChips = "";
      for (const tech of entry.techs) {
        techChips += `<span class="history-chip"><span class="chip-icon">${tech.icon}</span>${tech.name}</span>`;
      }

      el.innerHTML = `
        <div class="history-header">
          <span class="history-domain">${escapeHtml(entry.domain)}</span>
          <span class="history-time">${timeStr}</span>
        </div>
        <div class="history-techs">${techChips}</div>
      `;

      historyList.appendChild(el);
    });
  }

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase().trim();
    if (!query) {
      renderHistory(allHistory);
      return;
    }

    const filtered = allHistory.filter((entry) => {
      if (entry.domain.toLowerCase().includes(query)) return true;
      return entry.techs.some((t) => t.name.toLowerCase().includes(query));
    });

    renderHistory(filtered);
  });

  clearBtn.addEventListener("click", () => {
    confirmDialog.style.display = "flex";
  });

  cancelClear.addEventListener("click", () => {
    confirmDialog.style.display = "none";
  });

  confirmClear.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "CLEAR_HISTORY" }, () => {
      allHistory = [];
      renderHistory([]);
      confirmDialog.style.display = "none";
    });
  });

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  loadHistory();
});
