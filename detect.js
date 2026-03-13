(function () {
  const results = [];

  const globalChecks = {
    "__REACT_DEVTOOLS_GLOBAL_HOOK__": "React",
    "__NEXT_DATA__": "Next.js",
    "__next": "Next.js",
    "__VUE__": "Vue.js",
    "Vue": "Vue.js",
    "__vue__": "Vue.js",
    "__NUXT__": "Nuxt.js",
    "$nuxt": "Nuxt.js",
    "ng": "Angular",
    "getAllAngularRootElements": "Angular",
    "__svelte": "Svelte",
    "___gatsby": "Gatsby",
    "__remixContext": "Remix",
    "__remixManifest": "Remix",
    "_$HY": "SolidJS",
    "jQuery": "jQuery",
    "$": "jQuery",
    "_": "Lodash",
    "axios": "Axios",
    "gsap": "GSAP",
    "TweenMax": "GSAP",
    "TweenLite": "GSAP",
    "TimelineMax": "GSAP",
    "THREE": "Three.js",
    "d3": "D3.js",
    "Alpine": "Alpine.js",
    "moment": "Moment.js",
    "bootstrap": "Bootstrap",
    "Foundation": "Foundation",
    "wp": "WordPress",
    "wpApiSettings": "WordPress",
    "Shopify": "Shopify",
    "ShopifyAnalytics": "Shopify",
    "wixBiSession": "Wix",
    "Squarespace": "Squarespace",
    "Drupal": "Drupal",
    "drupalSettings": "Drupal",
    "Joomla": "Joomla",
    "ghost": "Ghost",
    "Webflow": "Webflow",
    "ga": "Google Analytics",
    "gtag": "Google Analytics",
    "google_tag_manager": "Google Tag Manager",
    "dataLayer": "Google Tag Manager",
    "hj": "Hotjar",
    "hjSiteSettings": "Hotjar",
    "analytics": "Segment",
    "mixpanel": "Mixpanel",
    "amplitude": "Amplitude",
    "plausible": "Plausible",
    "webpackJsonp": "Webpack",
    "webpackChunk": "Webpack",
    "__webpack_require__": "Webpack",
    "__vite__": "Vite",
    "parcelRequire": "Parcel",
    "__turbopack_require__": "Turbopack",
    "grecaptcha": "reCAPTCHA",
    "turnstile": "Cloudflare Turnstile",
    "Sentry": "Sentry",
    "__SENTRY__": "Sentry",
    "newrelic": "New Relic",
    "NREUM": "New Relic",
    "NREUMQ": "New Relic",
    "DD_RUM": "Datadog",
    "DD_LOGS": "Datadog",
    "Stripe": "Stripe",
    "FontAwesome": "Font Awesome"
  };

  const found = {};

  for (const [key, techName] of Object.entries(globalChecks)) {
    try {
      if (key in window && window[key] !== undefined && window[key] !== null) {
        if (!found[techName]) {
          found[techName] = [];
        }
        found[techName].push(key);
      }
    } catch (e) {}
  }

  for (const [techName, keys] of Object.entries(found)) {
    results.push({ name: techName, matchedKeys: keys });
  }

  window.postMessage({ type: "TSD_GLOBALS", data: results }, "*");
})();
