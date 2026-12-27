// app.ts: the SEC form API, written once with Hono and run anywhere
// (see entry-cloudflare.ts, entry-lambda.ts, entry-node.ts).
//
// Routes (all under /api):
//   GET  /api/health       uptime check, returns { ok: true }
//   POST /api/contact      contact form and Rebel REPO interest form
//   POST /api/newsletter   newsletter sign-up
//   POST /api/suggest      resource suggestion
//
// Every POST goes through the same checks, in order:
//   1. size limit (16 KB)        4. honeypot (bots get a fake success)
//   2. allowed Origin (blocks    5. Turnstile, when a secret is set
//      cross-site posts)         6. schema validation (validate.ts)
//   3. rate limit per IP
// Errors never echo internals back to the visitor.

import { Hono, type Context } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import type { z } from "zod";
import { contactSchema, newsletterSchema, suggestSchema, type Contact, type Newsletter, type Suggest } from "./validate.ts";
import { readConfig, inboxFor, type Config } from "./config.ts";
import { sendMail, notifyDiscord } from "./mail.ts";
import { createLimiter } from "./rate-limit.ts";

type Env = { Bindings: Record<string, string | undefined> };

// How to find the visitor's IP differs per runtime, and headers like
// X-Forwarded-For can be faked, so each entry file passes its own trusted
// method (see entry-*.ts). Used only for rate limiting.
export type Options = { clientIp?: (c: Context<Env>) => string | undefined };

export function createApp({ clientIp = () => undefined }: Options = {}) {
  const app = new Hono<Env>().basePath("/api");
  const allow = createLimiter(5, 10 * 60 * 1000); // 5 posts per 10 minutes per IP per route

  // Settings: Cloudflare bindings win, then process.env (Node, Lambda).
  const cfgOf = (c: Context<Env>): Config =>
    readConfig({ ...(globalThis as any).process?.env, ...(typeof c.env === "object" && c.env && !("event" in c.env) ? c.env : {}) });

  app.use("*", secureHeaders({ contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }));
  // CORS only matters when the API lives on a different domain than the site.
  app.use("*", (c, next) => cors({ origin: cfgOf(c).allowedOrigins, allowMethods: ["GET", "POST"], allowHeaders: ["Content-Type"], maxAge: 600 })(c, next));
  app.use("*", bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: "That message is too long." }, 413) }));

  app.get("/health", (c) => c.json({ ok: true }));

  // Shared pipeline for every form.
  async function handle<T extends { website?: string; turnstileToken?: string }>(
    c: Context<Env>, route: string, schema: z.ZodType<T>, deliver: (cfg: Config, data: T) => Promise<void>, okMessage: string,
  ) {
    const cfg = cfgOf(c);

    // 2. Origin must be one of ours. Browsers always send it on POST.
    const origin = c.req.header("Origin") || "";
    if (!cfg.allowedOrigins.includes(origin)) return c.json({ error: "Request blocked." }, 403);

    // 3. Rate limit by client IP (trusted source per runtime).
    const ip = clientIp(c) || "unknown";
    if (!allow(`${route}:${ip}`)) return c.json({ error: "Too many messages. Please try again later." }, 429);

    // Accept JSON (website) or a classic form post.
    let raw: unknown;
    try {
      const type = c.req.header("Content-Type") || "";
      raw = type.includes("application/json") ? await c.req.json() : Object.fromEntries(Object.entries(await c.req.parseBody()).map(([k, v]) => [k, String(v)]));
    } catch {
      return c.json({ error: "Could not read the form." }, 400);
    }

    // 4. Honeypot filled in: pretend it worked, send nothing.
    if (raw && typeof raw === "object" && (raw as any).website) return c.json({ ok: true, message: okMessage });

    // 6. Validate before anything else touches the data.
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const field = String(parsed.error.issues[0]?.path[0] ?? "form");
      return c.json({ error: `Please check the ${field} field.`, field }, 400);
    }

    // 5. Turnstile (only enforced when the secret is configured).
    if (cfg.turnstileSecret) {
      const hosts = cfg.allowedOrigins.map((o) => new URL(o).hostname);
      const ok = await verifyTurnstile(cfg.turnstileSecret, parsed.data.turnstileToken || "", ip, hosts);
      if (!ok) return c.json({ error: "Please complete the spam check and try again." }, 400);
    }

    try {
      await deliver(cfg, parsed.data);
      return c.json({ ok: true, message: okMessage });
    } catch (err) {
      console.error(`[${route}] delivery failed:`, (err as Error).message); // no visitor data in logs
      return c.json({ error: "We could not send that right now. Please try again or message us on Discord." }, 502);
    }
  }

  app.post("/contact", (c) =>
    handle(c, "contact", contactSchema, async (cfg, d: Contact) => {
      const toLine = d.to ? `For board member: ${d.to}\n` : "";
      await sendMail(cfg, {
        to: inboxFor(cfg, d.topic),
        subject: `[SEC website] ${d.topic}: ${d.name}`,
        replyTo: d.email,
        text: `${toLine}Topic: ${d.topic}\nName: ${d.name}\nEmail: ${d.email}\nOrganization: ${d.organization || "-"}\n\n${d.message}\n`,
      });
      await notifyDiscord(cfg, `New website message (${d.topic}) from ${d.name}. Check the board inbox.`);
    }, "Thanks! Your message is on its way to the board."),
  );

  app.post("/newsletter", (c) =>
    handle(c, "newsletter", newsletterSchema, async (cfg, d: Newsletter) => {
      // Note: forwards sign-ups to an inbox. Switch to a mailing list
      // service (Resend Audiences, Buttondown, Mailchimp) when the list grows.
      await sendMail(cfg, { to: cfg.to.newsletter, subject: "[SEC website] Newsletter sign-up", text: `New subscriber: ${d.email}\nConsent: yes\nDate: ${new Date().toISOString()}\n` });
    }, "You’re on the list. Watch your inbox."),
  );

  app.post("/suggest", (c) =>
    handle(c, "suggest", suggestSchema, async (cfg, d: Suggest) => {
      await sendMail(cfg, {
        to: cfg.to.resources,
        subject: `[SEC website] Resource suggestion: ${d.title}`,
        replyTo: d.email || undefined,
        text: `Title: ${d.title}\nURL: ${d.url}\nType: ${d.type || "-"}\nFrom: ${d.name || "-"} ${d.email || ""}\n\n${d.why}\n`,
      });
      await notifyDiscord(cfg, `New resource suggestion: ${d.title}`);
    }, "Thanks! The resource team will take a look."),
  );

  app.notFound((c) => c.json({ error: "Not found." }, 404));
  app.onError((err, c) => {
    console.error("[api] unhandled:", err.message);
    return c.json({ error: "Something went wrong." }, 500);
  });
  return app;
}

// Checks a Cloudflare Turnstile token with Cloudflare's API.
// Also checks the token was issued on one of our own sites.
async function verifyTurnstile(secret: string, token: string, ip: string, hosts: string[]): Promise<boolean> {
  if (!token) return false;
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip !== "unknown") body.append("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
    const data = (await res.json()) as { success?: boolean; hostname?: string };
    return data.success === true && hosts.includes(data.hostname || "");
  } catch {
    return false;
  }
}
