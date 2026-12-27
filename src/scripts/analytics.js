// analytics.js: starts Google Analytics 4 when the page has
// <meta name="ga-id" content="G-XXXX">. Base.astro adds that tag only if
// PUBLIC_GA_ID is set at build time, so with no ID nothing runs or loads.
const id = document.querySelector('meta[name="ga-id"]')?.content;
if (id) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  // anonymize_ip is on by default in GA4; this keeps ad features off.
  window.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
}
