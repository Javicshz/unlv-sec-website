// astro.config.mjs: build settings for the SEC website.
// Output is plain static files in dist/ that any host can serve
// (Cloudflare Pages, AWS S3 + CloudFront, Netlify, GitHub Pages, nginx).
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// The public address of the site. Used for canonical links, the sitemap
// and social previews. Set SITE_URL when you build, or edit the fallback.
// TODO: replace the fallback with the real domain.
const SITE_URL = process.env.SITE_URL || "https://unlvsec.org";

export default defineConfig({
  site: SITE_URL,
  trailingSlash: "always", // /about/ style links work the same on every host
  build: {
    format: "directory",          // about/index.html
    inlineStylesheets: "never",   // CSS stays in files (strict security headers)
  },
  vite: {
    // Keep every script in its own file so the Content Security Policy can
    // forbid inline scripts.
    build: { assetsInlineLimit: 0 },
  },
  integrations: [
    sitemap({
      // Unlisted pages stay out of the sitemap.
      filter: (page) => !page.includes("/rebel-repo/"),
    }),
  ],
});
