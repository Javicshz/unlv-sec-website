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
