// content.config.ts: the content collections website managers edit
// (through the CMS at /admin/ or by hand). Each entry is one YAML file:
//   src/content/events/<id>.yaml     one event
//   src/content/board/<id>.yaml      one board member
//   src/content/projects/<id>.yaml   one project team
//   src/content/resources/<id>.yaml  one resource (video, book, repo, guide)
//   src/content/news/<id>.yaml       one "what's new" item on the home page
//   src/content/posts/<id>.md        one blog post (event recap with photos)
//   src/content/spotlights/<id>.yaml one member spotlight (newest is shown)
//   src/content/guestbook/<id>.yaml  one approved guestbook entry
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
const image = z.string().refine((s) => s === "" || s.startsWith("/") || /^https?:\/\//.test(s), "Use an uploaded image or a /path").default("");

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
  posts: defineCollection({
    // Markdown files: the fields below go at the top, the post text after.
    loader: glob({ pattern: "*.md", base: "./src/content/posts" }),
    schema: z.object({
      title: z.string().min(1),
      date: day,
      summary: z.string().min(1),
      cover: image,
      coverAlt: z.string().default(""),
      photos: z.array(z.object({ src: z.string().min(1), alt: z.string().default("") })).default([]),
    }),
  }),
  spotlights: defineCollection({
    loader: yaml("spotlights"),
    schema: z.object({
      name: z.string().min(1),
      major: z.string().min(1),
      year: z.string().min(1),
      date: day, // when the spotlight went up; the newest one is "current"
      photo: image,
      bio: z.string().min(1),
      reason: z.string().min(1),
    }),
  }),
  guestbook: defineCollection({
    // Approved guestbook entries. Visitors' entries are emailed to the
    // board first; a manager adds the ones that pass review here.
    loader: yaml("guestbook"),
    schema: z.object({
      name: z.string().min(1).max(40),
      date: day,
      message: z.string().min(1).max(500),
      image: image,
    }),
  }),
};
