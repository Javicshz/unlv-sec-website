# UNLV Software Engineering Club website

The SEC website: an Astro static site (plain HTML/CSS/JS output) plus a small Hono API for the forms. The design is the Figma file "SEC Web Design", Look D ("Folded"), in the style of Sony.com around 2002.

- **Site**: builds to plain files in `dist/`. Any host can serve them: Cloudflare Pages, AWS S3 + CloudFront, Netlify, GitHub Pages or nginx.
- **API**: one codebase for the contact, newsletter, resource-suggestion and guestbook forms. It runs on Cloudflare Workers, AWS Lambda or a Node server.
- **CMS**: managers edit events, the board, projects, resources, news, blog posts, spotlights and guestbook entries at `/admin/` without touching code.

## How the website works

```
 Content files (YAML / Markdown)  ──►  Astro build  ──►  dist/ (plain HTML, CSS, JS)  ──►  any static host
        ▲                                                         │
        │ the CMS commits edits to GitHub                         │ forms POST JSON
        │ (host rebuilds in a minute or two)                      ▼
   /admin/ (Sveltia CMS)                                  /api/* (Hono API) ──► email (Resend) + Discord ping
```

1. **Content** lives in `src/content/` as small YAML or Markdown files: one file per event, board member, project, post and so on. `src/content.config.ts` describes each kind and checks every file at build time.
2. **Pages** in `src/pages/` read that content through `src/lib/content.js` and turn it into HTML. Shared parts (header, footer, cards, forms) are in `src/components/`, and every page uses `src/layouts/Base.astro` for the `<head>`, SEO tags and analytics.
3. **Styles** are plain CSS layered from general to specific: `tokens.css` (colours, fonts), `kit.css` (cut-corner boxes, buttons, header, footer), `components.css` (cards and sections), then one file per page that needs its own look (`rebel-repo.css`, `rebelhacks.css`, `claude-club.css`, `resources.css`, `contact.css`).
4. **Scripts** in `src/scripts/` are small and optional: the site works without them. They add search, the phone menu, the events calendar, form sending (`forms.js`), animations and the guestbook picture tools. A strict security policy blocks inline scripts, so every script is its own file.
5. **Editing**: a manager signs in at `/admin/`, changes an entry and presses Save. The CMS commits the file to GitHub, the host rebuilds, and the site updates. No database and no server to look after.
6. **Forms** send JSON to the API (`api/src/`). The API checks the request, then emails the right inbox and can post a short alert to Discord. It stores nothing.
7. **Checks**: `npm run check` builds the site, runs the API tests and opens every page in Chrome at desktop and phone sizes to look for errors.

## Quick start

```bash
npm install
npm run dev          # site at http://localhost:4321
npm run api:dev      # API at http://localhost:8787/api/health (copy .env.example to .env first)
npm run build        # static site into dist/
npm run check        # build + API tests + browser QA
```

Node 22.18 or newer is required. The API's TypeScript runs directly in Node, with no compile step.

## Where things live

| To change… | Edit |
|---|---|
| Events | `src/content/events/*.yaml` or the CMS |
| Board members, bios, photos | `src/content/board/*.yaml` or the CMS. Photos go in `public/images/team/` |
| Projects | `src/content/projects/*.yaml` or the CMS |
| Resources (Misli's hub) | `src/content/resources/*.yaml` or the CMS. Uploaded files go in `public/uploads/` |
| "What's new" on the home page | `src/content/news/*.yaml` or the CMS |
| Blog posts (event recaps with photos) | `src/content/posts/*.md` or the CMS "Blog" section; photos upload to `public/images/blog/` |
| Member spotlights (newest shows on the home page, older ones on /spotlight/) | `src/content/spotlights/*.yaml` or the CMS |
| Guestbook entries shown on the About page (approved ones only) | `src/content/guestbook/*.yaml` or the CMS ("Guestbook") |
| "About our members" interests on the About page | `memberInterests` in `src/data/site.js` |
| Home page photos (stock placeholders from Unsplash, free to use) | `public/images/stock/`: replace with real club photos, same file names |
| Scroll and hover animations | `src/scripts/motion.js` and the "Motion" block at the end of `src/styles/components.css` |
| Links (Discord, Instagram…), menu, FAQs, SEO keywords | `src/data/site.js` |
| RebelHacks facts, partners, fall hackathon | `src/data/rebelhacks.js` |
| RebelHacks page look (honeycomb hero, asterisk title animation) | `src/styles/rebelhacks.css`, `src/scripts/rh-wordmark.js`; logo in `public/images/rebelhacks-logo.webp` |
| Rebel REPO page look and its Student/Business form | `src/styles/rebel-repo.css`, `src/scripts/rebel-repo.js`; logos `public/images/rebel-repo*.svg` (made by `scripts/make-logo.mjs`, built like the SEC logo: a scarlet-and-navy tile with a git branch sits behind the R. `rebel-repo` is the main stacked logo, `rebel-repo-sec` adds the SEC logo for business outreach, `rebel-repo-wide` is one line for email signatures and banners, `rebel-repo-icon` is the tile alone; each has a `-white` version for dark backgrounds) |
| Guestbook (VS Code style editor) | `src/components/Guestbook.astro`, `src/scripts/guestbook.js`, the "Guestbook" block in `src/styles/components.css` |
| Colours, fonts, page width | `src/styles/tokens.css` |
| Cut-corner boxes, buttons, header, footer | `src/styles/kit.css` |
| Cards, panels, page sections | `src/styles/components.css` |
| Claude Builder Club look | `src/styles/claude-club.css` (mascot: `public/images/claude-mascot.svg`) |
| Resources and Contact page layouts | `src/styles/resources.css`, `src/styles/contact.css` |
| Page text and layout | `src/pages/*.astro` (one file per page) |
| Logo | Drawn by `scripts/make-logo.mjs` (run `node scripts/make-logo.mjs` after editing). Versions in `public/images/`: `logo.svg` (header), `logo-full.svg` (UNLV + name), `logo-white.svg` (dark backgrounds), `logo-circle.svg` (navy badge), `logo-circle-dark-bg.svg` (white badge for dark backgrounds) (badges, partner tiles), `favicon.svg`, plus PNG copies. Letters use Archivo Black, the name uses Bebas Neue |
| Header, footer, page `<head>` (SEO) | `src/components/Header.astro`, `Footer.astro`, `src/layouts/Base.astro` |

Every file starts with a comment that explains it. Content files are checked when the site builds (`src/content.config.ts`). A typo such as a bad date stops the build with a clear message, and the live site keeps working.

### Pages

`/`, `/about/` (with "About our members" and the guestbook), `/board/` plus one bio page per person (`/board/<id>/`), `/events/` (list, calendar and `.ics` downloads), `/projects/`, `/blog/` plus one page per post, `/spotlight/`, `/resources/`, `/clubs/` (AI and Data Science, Claude Builder Club, with FAQs), `/rebelhacks/`, `/contact/`, `/search.json` (search index), `/404`.

**Guestbook moderation:** visitors sign the guestbook on the About page. Nothing is published automatically. Each entry is emailed to `MAIL_TO_GUESTBOOK` (or the default inbox) with any picture attached, and Discord gets a ping. To approve one, open the CMS, add a "Guestbook" entry, copy the name and message, and upload the attached picture. Ignore the email to reject it. Pictures are shrunk in the browser to 1200 px and the API refuses anything that is not a real JPEG, PNG or WebP under 1.5 MB.

**Hidden:** `/rebel-repo/` is not in the menu, the sitemap or search results, and it carries `noindex`. Share the link directly. Anyone who has the link can open it. Its form posts to `/api/rebelrepo`. It asks whether the visitor is a student or a business, and the email to `MAIL_TO_REBELREPO` says which. Students must attach a PDF resume (up to 2 MB, checked by the API), which arrives as an email attachment. The page has its own look: UNLV Scarlet, Big Shoulders Display headings and Archivo body text.

### Cut-corner boxes in 30 seconds

```html
<div class="box wide-card orange">        <!-- box = cut corners; wide-card orange = a preset -->
  <i class="rb rb-tr rb-blue"></i>          <!-- optional ribbon on the top-right corner -->
  <h3>Title</h3><p>Text</p>
  <a class="btn btn-navy clip" href="/events/">Button</a>
</div>
```

You can reshape any box inline: `style="--fill: var(--red); --tl: 60px; --br: 60px"`. The header comment of `kit.css` explains every variable.

## Managing content (CMS)

1. Open `https://<your-site>/admin/` and sign in with GitHub. The person needs write access to the repo: add them under GitHub, Settings, Collaborators.
2. Pick a section (Events, Board, Projects, Resources, "What's new", Blog, Member spotlights or Guestbook). Add, edit or delete an entry, then press Save.
3. The CMS commits the change to GitHub. The host rebuilds and the site updates in a minute or two.

**One-time setup for GitHub sign-in:** deploy [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth), a free Cloudflare Worker, and set `base_url` in `public/admin/config.yml`. Until then, managers can use "Sign in with token" with a GitHub personal access token.

**Updating the CMS:** change the version in `public/admin/index.html` and replace the `integrity` hash: `curl -sL <script-url> | openssl dgst -sha384 -binary | openssl base64 -A`.

## Forms and email (API)

The forms post to `/api/contact`, `/api/newsletter`, `/api/suggest`, `/api/guestbook` and `/api/rebelrepo`. The API checks each submission in this order:

1. Size limit (16 KB; 2 MB for the guestbook, which can carry one picture; 3 MB for Rebel REPO, which can carry a PDF resume)
2. Allowed origin
3. Rate limit per IP
4. Honeypot
5. Optional Cloudflare Turnstile
6. Strict validation

It then emails the inbox set for that topic and can post a short alert to a private Discord channel. All settings are environment variables; see `.env.example`.

- **Email**: set `MAIL_PROVIDER=resend` and `RESEND_API_KEY` ([resend.com](https://resend.com), free tier). Verify the sending domain in Resend. To use Amazon SES instead, add a branch in `api/src/mail.ts`.
- **Routing**: `MAIL_TO_DEFAULT`, `MAIL_TO_SPONSOR`, `MAIL_TO_REBELHACKS`, `MAIL_TO_RESOURCES`, `MAIL_TO_NEWSLETTER`, `MAIL_TO_REBELREPO`, `MAIL_TO_GUESTBOOK`.
- **Spam check**: create a Turnstile widget in Cloudflare (free, works on any host). Set `PUBLIC_TURNSTILE_SITE_KEY` for the site build and `TURNSTILE_SECRET_KEY` for the API.
- **Newsletter**: sign-ups are forwarded to an inbox for now. Move them to a mailing list service (Resend Audiences, Buttondown) when the list grows.
- Run `npm run api:test` to check the security rules (20 tests).

## Deploying

The site and the API should share one domain (`/api/*` goes to the API), so no cross-site setup is needed.

### Cloudflare (recommended, free)

1. **Site:** Cloudflare Pages, then connect the GitHub repo. Build command `npm run build`, output folder `dist`. Add the `SITE_URL`, `PUBLIC_GA_ID` and `PUBLIC_TURNSTILE_SITE_KEY` variables. `public/_headers` applies the security headers automatically.
2. **API:** `cd api && npx wrangler deploy`. Set secrets with `npx wrangler secret put RESEND_API_KEY`, and uncomment the `routes` line in `api/wrangler.toml` so `yourdomain/api/*` reaches the Worker.

### AWS

1. **Site:** upload `dist/` to S3 and put CloudFront in front of it. Map 403/404 errors to `/404.html` with status 404. Copy the headers from `public/_headers` into a CloudFront response headers policy.
2. **API:** bundle the Lambda entry:

   ```bash
   npx esbuild api/src/entry-lambda.ts --bundle --platform=node --target=node22 --format=esm --outfile=api/dist/index.mjs
   ```

   Create a Lambda function (handler `index.handler`) with a Function URL. Add a CloudFront behavior that sends `/api/*` to it.

### Any server (Docker, VPS)

Serve `dist/` with nginx or Caddy, and copy the headers from `public/_headers`. Run `node api/src/entry-node.ts` under a process manager. Proxy `/api/` to port 8787 and set `TRUST_PROXY=true`.

## SEO and Google Analytics

- Every page has its own title, description, canonical link, Open Graph and Twitter tags, and structured data: Organization (a UNLV student organization), Event for every event and RebelHacks, FAQPage, and Person. `sitemap-index.xml` and `robots.txt` are generated at build time. Keywords are in `src/data/site.js`.
- **Google Analytics 4:** create a GA4 property and copy the measurement ID (`G-XXXXXXX`). Set `PUBLIC_GA_ID` in the host's build settings and rebuild. Leave it empty to turn analytics off; then no Google code loads.
- **After launch:** add the site to [Google Search Console](https://search.google.com/search-console), submit `/sitemap-index.xml`, and ask UNLV pages (Involvement Center, the CS department) to link to the site. Links from unlv.edu pages help search ranking the most.
- Set the real domain in `SITE_URL` (or the fallback in `astro.config.mjs`), in `public/admin/config.yml` and in the API's `ALLOWED_ORIGINS`.

## Testing and bug finding

`npm run qa` (after `npm run build`) opens every page in your installed Chrome at **1920×1080** and **390×844** and reports:

- JavaScript errors
- 404s, broken images and missing alt text
- sideways scrolling
- footers taller than the flat-footer rule allows
- broken interactions: the calendar, filters, the project dialog, the phone menu and search

Screenshots of every page go to `qa/out/`. Add `-- --external` to also check outside links.

## Security summary

- A strict Content Security Policy blocks inline scripts. All scripts are bundled files, and JSON in pages is escaped.
- HSTS, nosniff, `frame-ancestors 'none'`, a strict Referrer-Policy and a locked-down Permissions-Policy.
- The API validates every field with length limits. It strips control characters, blocks email header injection, and only accepts http(s) links.
- The API checks the origin, rate-limits by an IP taken from a source that cannot be faked on each runtime, and uses a honeypot and optional Turnstile (with hostname check).
- Error messages are generic, logs contain no visitor data, and outgoing requests have timeouts.
- Secrets live only in host environment variables. `.env` is git-ignored.
- For a hard global rate limit, add a Cloudflare WAF rate-limiting rule or an AWS WAF rate-based rule in front of `/api/*`.

## Placeholders to replace

- **Sample content:** the three member spotlights (Alex, Priya, Marcus) and the two blog posts are made up. Replace them in the CMS.
- **Photos:** home group photo (`.stage-photo` in `src/pages/index.astro`) and board headshots (`photo:` in each board file).
- **Bios:** each officer should rewrite their own. Titles for Andrew and Lauren are "Board Officer" until confirmed.
- **Events:** dates and rooms other than RebelHacks (Feb 20 to 21, 2027).
- **Projects:** entries marked "(example)".
- **Club email:** `site.email` in `src/data/site.js`.
- **Domain:** `unlvsec.org` is a stand-in.
- **Logos:** Claude Builder Club, Layer Zero and Cyber Clinic show text badges until logos are added to `public/images/logos/`.
- **Fall 2027 hackathon date:** set in `src/data/rebelhacks.js`.
