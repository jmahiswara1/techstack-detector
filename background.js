const tabResults = new Map();

let signatures = [];

async function loadSignatures() {
  try {
    const url = chrome.runtime.getURL("signatures.json");
    const resp = await fetch(url);
    signatures = await resp.json();
  } catch (e) {
    console.warn("[TSD] Failed to load signatures in background:", e);
  }
}

loadSignatures();

function matchHeaderDetectors(headers) {
  const detected = [];

  for (const sig of signatures) {
    if (!sig.detectors.header) continue;
    const { key, pattern, confidence } = sig.detectors.header;

    for (const header of headers) {
      if (header.name.toLowerCase() === key.toLowerCase()) {
        try {
          const regex = new RegExp(pattern, "i");
          if (regex.test(header.value)) {
            detected.push({
              name: sig.name,
              category: sig.category,
              icon: sig.icon,
              website: sig.website,
              confidence: confidence,
              method: "header",
            });
          }
        } catch (e) {}
      }
    }
  }

  return detected;
}

chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    if (details.type !== "main_frame") return;
    if (!details.responseHeaders) return;

    const headerResults = matchHeaderDetectors(details.responseHeaders);

    if (headerResults.length > 0) {
      const existing = tabResults.get(details.tabId) || {
        techs: [],
        url: details.url,
        domain: new URL(details.url).hostname,
      };

      for (const hr of headerResults) {
        const idx = existing.techs.findIndex((t) => t.name === hr.name);
        if (idx === -1) {
          existing.techs.push(hr);
        } else if (existing.techs[idx].confidence < hr.confidence) {
          existing.techs[idx] = hr;
        }
      }

      tabResults.set(details.tabId, existing);
      updateBadge(details.tabId, existing.techs.length);
    }
  },
  { urls: ["<all_urls>"] },
  ["responseHeaders"]
);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "DETECTION_RESULT" && sender.tab) {
    const tabId = sender.tab.id;
    const existing = tabResults.get(tabId) || {
      techs: [],
      url: message.url,
      domain: message.domain,
    };

    for (const tech of message.data) {
      const idx = existing.techs.findIndex((t) => t.name === tech.name);
      if (idx === -1) {
        existing.techs.push(tech);
      } else if (existing.techs[idx].confidence < tech.confidence) {
        existing.techs[idx] = tech;
      }
    }

    existing.techs.sort((a, b) => b.confidence - a.confidence);
    existing.url = message.url;
    existing.domain = message.domain;

    tabResults.set(tabId, existing);
    updateBadge(tabId, existing.techs.length);

    saveToHistory(existing);
  }

  if (message.type === "GET_RESULTS") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        const data = tabResults.get(tabs[0].id);
        sendResponse(data || null);
      } else {
        sendResponse(null);
      }
    });
    return true;
  }

  if (message.type === "RESCAN") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        tabResults.delete(tabs[0].id);
        updateBadge(tabs[0].id, 0);
        chrome.scripting.executeScript(
          {
            target: { tabId: tabs[0].id },
            files: ["content.js"],
          },
          () => {
            sendResponse({ ok: true });
          }
        );
      }
    });
    return true;
  }

  if (message.type === "GET_HISTORY") {
    chrome.storage.local.get(["tsd_history"], (result) => {
      sendResponse(result.tsd_history || []);
    });
    return true;
  }

  if (message.type === "CLEAR_HISTORY") {
    chrome.storage.local.set({ tsd_history: [] }, () => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message.type === "GET_SETTINGS") {
    chrome.storage.sync.get(["tsd_settings"], (result) => {
      sendResponse(result.tsd_settings || { scanMode: "auto" });
    });
    return true;
  }

  if (message.type === "SAVE_SETTINGS") {
    chrome.storage.sync.set({ tsd_settings: message.settings }, () => {
      sendResponse({ ok: true });
    });
    return true;
  }
});

function updateBadge(tabId, count) {
  const text = count > 0 ? String(count) : "";
  chrome.action.setBadgeText({ text: text, tabId: tabId });
  chrome.action.setBadgeBackgroundColor({ color: "#4F46E5", tabId: tabId });
}

function saveToHistory(data) {
  chrome.storage.local.get(["tsd_history"], (result) => {
    const history = result.tsd_history || [];
    const entry = {
      domain: data.domain,
      url: data.url,
      techs: data.techs.map((t) => ({
        name: t.name,
        category: t.category,
        icon: t.icon,
        confidence: t.confidence,
      })),
      timestamp: Date.now(),
    };

    const existingIdx = history.findIndex((h) => h.domain === data.domain);
    if (existingIdx !== -1) {
      history[existingIdx] = entry;
    } else {
      history.unshift(entry);
    }

    const trimmed = history.slice(0, 200);
    chrome.storage.local.set({ tsd_history: trimmed });
  });
}

chrome.tabs.onRemoved.addListener((tabId) => {
  tabResults.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading") {
    tabResults.delete(tabId);
    updateBadge(tabId, 0);
  }
});
