// robots.txt.js: builds /robots.txt with the right sitemap address.
// Rebel REPO is not listed here on purpose: naming it would advertise it.
// It stays out of search engines through its noindex tag instead.
export function GET({ site }) {
  const base = site.toString().replace(/\/$/, "");
  return new Response(`User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${base}/sitemap-index.xml\n`, {
    headers: { "Content-Type": "text/plain" },
  });
}
