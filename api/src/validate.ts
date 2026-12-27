// validate.ts: the rules every form submission must pass.
// The website checks fields too, but only these server-side checks count:
// anyone can send requests without using the website.
import { z } from "zod";

// Contact topics. Must match the topic values in src/pages/contact.astro
// (rebelrepo comes from the hidden Rebel REPO page).
export const TOPICS = ["general", "join", "sponsor", "rebelhacks", "workshop", "project", "rebelrepo"] as const;

// Remove control characters (except new lines and tabs in long text) so
// nothing odd reaches an email client or a log.
const clean = (s: string, multiline = false) =>
  s.replace(multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, "").trim();

const line = (max: number) => z.string().max(max * 2).transform((s) => clean(s)).pipe(z.string().max(max));
const text = (min: number, max: number) =>
  z.string().max(max * 2).transform((s) => clean(s, true)).pipe(z.string().min(min).max(max));
const email = z.string().max(254).transform((s) => clean(s).toLowerCase()).pipe(z.email().max(254));
const optional = <T extends z.ZodType>(schema: T) => z.union([z.literal(""), schema]).optional();

// Fields every form may carry: the honeypot and the Turnstile token.
const common = {
  website: z.string().max(200).optional(),      // honeypot: must stay empty
  turnstileToken: z.string().max(2048).optional(),
};

export const contactSchema = z.object({
  ...common,
  topic: z.enum(TOPICS),
  name: line(80).pipe(z.string().min(1)),
  email,
  organization: optional(line(120)),
  message: text(10, 4000),
  // Board member id from a "Message <name>" link, e.g. "richies".
  to: optional(z.string().regex(/^[a-z0-9-]{1,40}$/)),
  // Rebel REPO form only: who is writing, and an optional GitHub,
  // portfolio or business website link.
  audience: optional(z.enum(["client", "student"])),
  role: optional(line(60)),
  link: optional(z.string().max(500).transform((s) => clean(s)).pipe(z.url({ protocol: /^https?$/ }))),
});

// Guestbook pictures: the browser shrinks them to 1200 px before sending,
// so 1.5 MB is plenty. Only JPEG, PNG and WebP, checked by their first
// bytes (not just the label the browser sends).
export const GUESTBOOK_MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;
const IMAGE_TYPES = {
  "image/jpeg": (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/webp": (b: Uint8Array) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
} as const;
export type GuestImage = { type: keyof typeof IMAGE_TYPES; base64: string; bytes: number };

/** Reads a data: URL and returns the image, or null if it is not an allowed, small enough picture. */
export function readImage(dataUrl: string): GuestImage | null {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m) return null;
  const type = m[1] as keyof typeof IMAGE_TYPES, base64 = m[2];
  const bytes = Math.floor((base64.length * 3) / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
  if (bytes > GUESTBOOK_MAX_IMAGE_BYTES || bytes < 16) return null;
  const head = Uint8Array.from(atob(base64.slice(0, 24)), (ch) => ch.charCodeAt(0));
  return IMAGE_TYPES[type](head) ? { type, base64, bytes } : null;
}

// Rebel REPO resumes: PDF only, up to 2 MB, checked by the file's first
// bytes ("%PDF-"), not by the name the browser sends.
export const RESUME_MAX_BYTES = 2 * 1024 * 1024;
export type Resume = { base64: string; bytes: number };
export function readResume(dataUrl: string): Resume | null {
  const m = /^data:application\/pdf;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m) return null;
  const base64 = m[1];
  const bytes = Math.floor((base64.length * 3) / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
  if (bytes > RESUME_MAX_BYTES || bytes < 64) return null;
  return atob(base64.slice(0, 8)).startsWith("%PDF-") ? { base64, bytes } : null;
}

// The Rebel REPO form: the contact fields plus a resume, which students
// must send (businesses do not).
export const repoSchema = contactSchema
  .extend({ resume: optional(z.string().max(2_900_000).refine((s) => readResume(s) !== null, "Attach your resume as a PDF under 2 MB")) })
  .refine((d) => d.audience !== "student" || !!d.resume, { message: "Students need to attach a resume", path: ["resume"] });

export const guestbookSchema = z.object({
  ...common,
  name: line(40).pipe(z.string().min(1)),
  message: text(1, 500),
  image: optional(z.string().max(2_100_000).refine((s) => readImage(s) !== null, "Use a JPEG, PNG or WebP picture under 1.5 MB")),
});

export const newsletterSchema = z.object({
  ...common,
  email,
  consent: z.literal("yes"),
});

export const suggestSchema = z.object({
  ...common,
  name: optional(line(80)),
  email: optional(email),
  title: line(140).pipe(z.string().min(1)),
  url: z.string().max(500).transform((s) => clean(s)).pipe(z.url({ protocol: /^https?$/ })),
  type: optional(line(40)),
  why: text(1, 1000),
});

export type Contact = z.infer<typeof contactSchema>;
export type Newsletter = z.infer<typeof newsletterSchema>;
export type Suggest = z.infer<typeof suggestSchema>;
export type Guestbook = z.infer<typeof guestbookSchema>;
export type Repo = z.infer<typeof repoSchema>;
