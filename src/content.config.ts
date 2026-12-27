// content.config.ts: the content collections website managers edit
// (through the CMS at /admin/ or by hand). Each entry is one YAML file:
//   src/content/events/<id>.yaml     one event
//   src/content/board/<id>.yaml      one board member
//   src/content/projects/<id>.yaml   one project team
//   src/content/resources/<id>.yaml  one resource (video, book, repo, guide)
//   src/content/news/<id>.yaml       one "what's new" item on the home page
// The file name (without .yaml) becomes the id used in links.
//
// The schemas below check every entry at build time. If someone saves a
// bad value (a date in the wrong format, a missing title), the build
// fails with a clear message and the live site keeps the last good version.
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// YAML can turn 2027-02-03 into a Date and 08:00 into a number (480).
// These helpers turn both back into the plain text the site expects.
const day = z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"));
const time = z.preprocess(
  (v) => (typeof v === "number" ? `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}` : v),
  z.string().regex(/^\d{2}:\d{2}$/, "Use 24-hour HH:MM"),
);
const url = z.string().refine((s) => s === "" || s.startsWith("/") || /^https?:\/\//.test(s), "Use a full https:// link or a /path").default("");
const yaml = (folder: string) => glob({ pattern: "*.{yaml,yml}", base: `./src/content/${folder}` });

export const collections = {
  events: defineCollection({
    loader: yaml("events"),
    schema: z.object({
      title: z.string().min(1),
      date: day,
      end: day.optional(),
      start: time,
      finish: time,
      time: z.string().min(1),
      type: z.enum(["Meeting", "Workshop", "Career", "Hackathon", "Social"]),
      place: z.string().default("UNLV campus, room TBA"),
      blurb: z.string().min(1),
      link: url,
    }),
  }),
  board: defineCollection({
    loader: yaml("board"),
    schema: z.object({
      order: z.number().default(100),
      name: z.string().min(1),
      role: z.string().min(1),
      photo: url,
      linkedin: url,
      bio: z.string().min(1),
      ask: z.array(z.string()).default([]),
    }),
  }),
  projects: defineCollection({
    loader: yaml("projects"),
    schema: z.object({
      order: z.number().default(100),
      name: z.string().min(1),
      status: z.enum(["Recruiting", "In progress", "Shipped"]),
      stack: z.array(z.string()).default([]),
      pattern: z.enum(["halftone", "chevron", "octagon"]).default("halftone"),
      lead: z.string().default(""),
      text: z.string().min(1),
      needs: z.string().default(""),
      repo: url,
      demo: url,
    }),
  }),
  resources: defineCollection({
    loader: yaml("resources"),
    schema: z.object({
      group: z.enum(["youtube", "courses", "books", "github", "docs"]),
      order: z.number().default(100),
      name: z.string().min(1),
      // A web link, or an uploaded file (CMS "Upload a file" field). One is required.
      url: url,
      file: z.string().default(""),
      by: z.string().default(""),
      topic: z.string().min(1),
      free: z.boolean().default(true),
      note: z.string().min(1),
    }).refine((r) => r.url || r.file, { message: "Add a link or upload a file", path: ["url"] }),
  }),
  news: defineCollection({
    loader: yaml("news"),
    schema: z.object({ title: z.string().min(1), date: day, text: z.string().min(1) }),
  }),
};
