document.addEventListener("DOMContentLoaded", () => {
  const scanModeRadios = document.querySelectorAll('input[name="scanMode"]');
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const techCount = document.getElementById("techCount");
  const toast = document.getElementById("toast");

  chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (settings) => {
    if (settings && settings.scanMode) {
      for (const radio of scanModeRadios) {
        radio.checked = radio.value === settings.scanMode;
      }
    }
  });

  fetch(chrome.runtime.getURL("signatures.json"))
    .then((r) => r.json())
    .then((sigs) => {
      techCount.textContent = `${sigs.length} technologies`;
    })
    .catch(() => {
      techCount.textContent = "—";
    });

  for (const radio of scanModeRadios) {
    radio.addEventListener("change", () => {
      const mode = document.querySelector('input[name="scanMode"]:checked').value;
      chrome.runtime.sendMessage(
        { type: "SAVE_SETTINGS", settings: { scanMode: mode } },
        () => {
          showToast("Settings saved!");
        }
      );
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "CLEAR_HISTORY" }, () => {
      showToast("History cleared!");
    });
  });

  function showToast(message) {
    toast.textContent = message;
    toast.style.display = "block";
    setTimeout(() => {
      toast.style.display = "none";
    }, 2000);
  }
});
