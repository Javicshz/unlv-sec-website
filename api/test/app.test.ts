// app.test.ts: checks the API's security and validation rules.
// Run: npm run api:test   (uses Node's built-in test runner, no extra tools)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.ts";
import { headerSafe } from "../src/mail.ts";
import { createLimiter } from "../src/rate-limit.ts";

process.env.ALLOWED_ORIGINS = "https://unlvsec.org";
process.env.MAIL_PROVIDER = "console";
process.env.MAIL_TO_DEFAULT = "board@example.com";
console.log = () => {}; // keep test output quiet

let ipCounter = 0;
const makeApp = () => createApp({ clientIp: (c) => c.req.header("CF-Connecting-IP") });
const post = (app: ReturnType<typeof createApp>, path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(`/api/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://unlvsec.org", "CF-Connecting-IP": `10.0.0.${++ipCounter}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const goodContact = { topic: "general", name: "Ada", email: "ada@example.com", message: "Hello, I would like to join SEC." };

test("health check", async () => {
  const res = await makeApp().request("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("valid contact message is accepted", async () => {
  const res = await post(makeApp(), "contact", goodContact);
  assert.equal(res.status, 200);
});

test("wrong or missing Origin is blocked", async () => {
  const app = makeApp();
  assert.equal((await post(app, "contact", goodContact, { Origin: "https://evil.example" })).status, 403);
  const res = await app.request("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(goodContact) });
  assert.equal(res.status, 403);
});

test("invalid fields are rejected with a field name", async () => {
  const app = makeApp();
  const bad = await post(app, "contact", { ...goodContact, email: "not-an-email" });
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).field, "email");
  assert.equal((await post(app, "contact", { ...goodContact, topic: "hacker" })).status, 400);
  assert.equal((await post(app, "contact", { ...goodContact, message: "x".repeat(4001) })).status, 400);
  assert.equal((await post(app, "contact", { ...goodContact, to: "../etc" })).status, 400);
});

test("honeypot gets a fake success", async () => {
  const res = await post(makeApp(), "contact", { ...goodContact, website: "spam.example" });
  assert.equal(res.status, 200);
});

test("oversized body is refused", async () => {
  const res = await post(makeApp(), "contact", { ...goodContact, message: "x".repeat(20_000) });
  assert.equal(res.status, 413);
});

test("broken JSON is a 400, not a crash", async () => {
  assert.equal((await post(makeApp(), "contact", "{nope")).status, 400);
});

test("rate limit kicks in after 5 posts from one IP", async () => {
  const app = makeApp();
  const h = { "CF-Connecting-IP": "10.9.9.9" };
  for (let i = 0; i < 5; i++) assert.equal((await post(app, "contact", goodContact, h)).status, 200);
  assert.equal((await post(app, "contact", goodContact, h)).status, 429);
});

test("newsletter needs consent", async () => {
  const app = makeApp();
  assert.equal((await post(app, "newsletter", { email: "a@b.co" })).status, 400);
  assert.equal((await post(app, "newsletter", { email: "a@b.co", consent: "yes" })).status, 200);
});

test("suggestions only accept http(s) links", async () => {
  const app = makeApp();
  const base = { title: "MDN", why: "Great docs" };
  assert.equal((await post(app, "suggest", { ...base, url: "javascript:alert(1)" })).status, 400);
  assert.equal((await post(app, "suggest", { ...base, url: "https://developer.mozilla.org/" })).status, 200);
});

test("security headers are set", async () => {
  const res = await makeApp().request("/api/health");
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  assert.ok(res.headers.get("Content-Security-Policy")?.includes("default-src 'none'"));
});

test("email headers cannot be injected", () => {
  assert.equal(headerSafe("Hi\r\nBcc: victim@example.com"), "Hi Bcc: victim@example.com");
});

test("limiter memory is capped", () => {
  const allow = createLimiter(5, 60_000, 3);
  for (const k of ["a", "b", "c"]) assert.equal(allow(k, 0), true);
  assert.equal(allow("d", 0), false); // full: new keys refused
  assert.equal(allow("d", 120_000), true); // old keys expired and swept
});

test("missing mail provider fails instead of silently dropping mail", async () => {
  const saved = process.env.MAIL_PROVIDER;
  delete process.env.MAIL_PROVIDER;
  const res = await post(makeApp(), "contact", goodContact);
  process.env.MAIL_PROVIDER = saved;
  assert.equal(res.status, 502);
});

test("entry files load", async () => {
  await import("../src/entry-cloudflare.ts");
  await import("../src/entry-lambda.ts");
});

test("limiter window resets", () => {
  const allow = createLimiter(1, 1000);
  assert.equal(allow("k", 0), true);
  assert.equal(allow("k", 10), false);
  assert.equal(allow("k", 1001), true);
});

// ---------- Rebel REPO fields and guestbook ----------
// A real 1x1 PNG, and a fake "PNG" that is really text.
const PNG_1PX = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const FAKE_PNG = "data:image/png;base64," + Buffer.from("<script>alert(1)</script> not really a picture").toString("base64");

test("Rebel REPO audience and link are checked", async () => {
  const app = makeApp();
  const repo = { ...goodContact, topic: "rebelrepo", audience: "student", link: "https://github.com/ada" };
  assert.equal((await post(app, "contact", repo)).status, 200);
  assert.equal((await post(app, "contact", { ...repo, audience: "admin" })).status, 400);
  assert.equal((await post(app, "contact", { ...repo, link: "javascript:alert(1)" })).status, 400);
});

test("guestbook accepts text and a real small picture", async () => {
  const app = makeApp();
  assert.equal((await post(app, "guestbook", { name: "Ada", message: "Hi SEC!" })).status, 200);
  assert.equal((await post(app, "guestbook", { name: "Ada", message: "Hi SEC!", image: PNG_1PX })).status, 200);
});

test("guestbook rejects fake, wrong-type and oversized pictures", async () => {
  const app = makeApp();
  assert.equal((await post(app, "guestbook", { name: "Ada", message: "Hi", image: FAKE_PNG })).status, 400);
  assert.equal((await post(app, "guestbook", { name: "Ada", message: "Hi", image: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" })).status, 400);
  assert.equal((await post(app, "guestbook", { name: "Ada", message: "x".repeat(501) })).status, 400);
  const huge = "data:image/png;base64," + "A".repeat(2_300_000);
  assert.equal((await post(app, "guestbook", { name: "Ada", message: "Hi", image: huge })).status, 413);
});

// ---------- Rebel REPO resume ----------
const PDF = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n" + "x".repeat(200)).toString("base64");
const repoStudent = { topic: "rebelrepo", audience: "student", name: "Ada", email: "ada@example.com", organization: "CS, junior", message: "I would love to join a team." };

test("Rebel REPO students must attach a real PDF resume", async () => {
  const app = makeApp();
  assert.equal((await post(app, "rebelrepo", repoStudent)).status, 400);
  assert.equal((await post(app, "rebelrepo", { ...repoStudent, resume: PDF })).status, 200);
  const fake = "data:application/pdf;base64," + Buffer.from("<html>not a pdf</html>".repeat(5)).toString("base64");
  assert.equal((await post(app, "rebelrepo", { ...repoStudent, resume: fake })).status, 400);
  assert.equal((await post(app, "rebelrepo", { ...repoStudent, audience: "client" })).status, 200);
});
