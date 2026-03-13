(async function () {
  let signatures = [];

  try {
    const url = chrome.runtime.getURL("signatures.json");
    const resp = await fetch(url);
    signatures = await resp.json();
  } catch (e) {
    console.warn("[TSD] Failed to load signatures:", e);
    return;
  }

  const detectedTechs = new Map();

  function addDetection(name, method, confidence) {
    const existing = detectedTechs.get(name);
    if (!existing || existing.confidence < confidence) {
      detectedTechs.set(name, { method, confidence });
    }
  }

  function runDomDetectors() {
    for (const sig of signatures) {
      if (!sig.detectors.dom) continue;
      const { selectors, confidence } = sig.detectors.dom;
      for (const selector of selectors) {
        try {
          if (document.querySelector(selector)) {
            addDetection(sig.name, "dom", confidence);
            break;
          }
        } catch (e) {}
      }
    }
  }

  function runScriptDetectors() {
    const scriptTags = document.querySelectorAll("script[src]");
    const linkTags = document.querySelectorAll("link[href]");

    const allSrcs = [];
    scriptTags.forEach((s) => allSrcs.push(s.getAttribute("src") || ""));
    linkTags.forEach((l) => allSrcs.push(l.getAttribute("href") || ""));

    const srcString = allSrcs.join("\n");

    for (const sig of signatures) {
      if (!sig.detectors.script) continue;
      const { patterns, confidence } = sig.detectors.script;
      for (const pattern of patterns) {
        try {
          const regex = new RegExp(pattern, "i");
          if (regex.test(srcString)) {
            addDetection(sig.name, "script", confidence);
            break;
          }
        } catch (e) {}
      }
    }
  }

  function runMetaDetectors() {
    for (const sig of signatures) {
      if (!sig.detectors.meta) continue;
      const { name, pattern, confidence } = sig.detectors.meta;
      try {
        const meta = document.querySelector(`meta[name="${name}"]`);
        if (meta) {
          const content = meta.getAttribute("content") || "";
          const regex = new RegExp(pattern, "i");
          if (regex.test(content)) {
            addDetection(sig.name, "meta", confidence);
          }
        }
      } catch (e) {}
    }
  }

  function runCookieDetectors() {
    const cookies = document.cookie || "";
    for (const sig of signatures) {
      if (!sig.detectors.cookie) continue;
      const { patterns, confidence } = sig.detectors.cookie;
      for (const pattern of patterns) {
        try {
          const regex = new RegExp(pattern, "i");
          if (regex.test(cookies)) {
            addDetection(sig.name, "cookie", confidence);
            break;
          }
        } catch (e) {}
      }
    }
  }

  function runCdnDetectors() {
    const scriptTags = document.querySelectorAll("script[src]");
    const linkTags = document.querySelectorAll("link[href]");
    const imgTags = document.querySelectorAll("img[src]");

    const allUrls = [];
    scriptTags.forEach((s) => allUrls.push(s.getAttribute("src") || ""));
    linkTags.forEach((l) => allUrls.push(l.getAttribute("href") || ""));
    imgTags.forEach((i) => allUrls.push(i.getAttribute("src") || ""));

    const urlString = allUrls.join("\n");

    for (const sig of signatures) {
      if (!sig.detectors.cdn) continue;
      const { patterns, confidence } = sig.detectors.cdn;
      for (const pattern of patterns) {
        try {
          const regex = new RegExp(pattern, "i");
          if (regex.test(urlString)) {
            addDetection(sig.name, "cdn", confidence);
            break;
          }
        } catch (e) {}
      }
    }
  }

  runDomDetectors();
  runScriptDetectors();
  runMetaDetectors();
  runCookieDetectors();
  runCdnDetectors();

  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("detect.js");
  script.onload = function () {
    this.remove();
  };
  (document.head || document.documentElement).appendChild(script);

  window.addEventListener("message", function handler(event) {
    if (event.source !== window) return;
    if (!event.data || event.data.type !== "TSD_GLOBALS") return;

    window.removeEventListener("message", handler);

    const globalResults = event.data.data || [];

    for (const result of globalResults) {
      const sig = signatures.find((s) => s.name === result.name);
      if (sig && sig.detectors.global) {
        addDetection(sig.name, "global", sig.detectors.global.confidence);
      }
    }

    const finalResults = [];
    for (const sig of signatures) {
      const detection = detectedTechs.get(sig.name);
      if (detection) {
        finalResults.push({
          name: sig.name,
          category: sig.category,
          icon: sig.icon,
          website: sig.website,
          confidence: detection.confidence,
          method: detection.method,
        });
      }
    }

    finalResults.sort((a, b) => b.confidence - a.confidence);

    chrome.runtime.sendMessage({
      type: "DETECTION_RESULT",
      data: finalResults,
      url: window.location.href,
      domain: window.location.hostname,
    });
  });

  setTimeout(() => {
    const finalResults = [];
    for (const sig of signatures) {
      const detection = detectedTechs.get(sig.name);
      if (detection) {
        finalResults.push({
          name: sig.name,
          category: sig.category,
          icon: sig.icon,
          website: sig.website,
          confidence: detection.confidence,
          method: detection.method,
        });
      }
    }

    if (finalResults.length > 0) {
      finalResults.sort((a, b) => b.confidence - a.confidence);
      chrome.runtime.sendMessage({
        type: "DETECTION_RESULT",
        data: finalResults,
        url: window.location.href,
        domain: window.location.hostname,
      });
    }
  }, 3000);
})();
