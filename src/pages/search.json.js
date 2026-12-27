// search.json.js: builds /search.json at build time from the content collections.
// The header search (scripts/site.js) downloads it the first time
// someone types. Add new pages to `pages` below so search can find them.
import { getEvents, getBoard, getProjects, getResourceGroups, getPosts, getSpotlights } from "../lib/content.js";

const pages = [
  { title: "Home", url: "/", text: "UNLV Software Engineering Club: workshops, projects and RebelHacks." },
  { title: "About SEC", url: "/about/", text: "Who we are, what we do and how to join.", tags: "join faq membership" },
  { title: "Board", url: "/board/", text: "The students who run SEC.", tags: "officers president team" },
  { title: "Events", url: "/events/", text: "Spring calendar: workshops, meetings, career nights.", tags: "calendar schedule" },
  { title: "Projects", url: "/projects/", text: "Student project teams and how to join one.", tags: "teams build" },
  { title: "Resources", url: "/resources/", text: "YouTube, books, GitHub repos and guides we recommend.", tags: "learn study videos" },
  { title: "Clubs", url: "/clubs/", text: "The AI and Data Science club and the Claude Builder Club.", tags: "ai data science claude machine learning" },
  { title: "RebelHacks", url: "/rebelhacks/", text: "UNLV’s 24-hour student hackathon.", tags: "hackathon rebelhacks teams" },
  { title: "Blog", url: "/blog/", text: "Recaps and photos from our events.", tags: "news photos recap" },
  { title: "Member spotlight", url: "/spotlight/", text: "Members doing great work in SEC.", tags: "spotlight members" },
  { title: "Contact", url: "/contact/", text: "Message the board, sponsor SEC or partner with us.", tags: "email sponsor" },
];

export async function GET() {
  const [events, board, projects, resourceGroups, posts, spotlights] = await Promise.all([getEvents(), getBoard(), getProjects(), getResourceGroups(), getPosts(), getSpotlights()]);
  const items = [
    ...pages.map((p) => ({ kind: "Page", ...p })),
    ...events.map((e) => ({ kind: "Event", title: e.title, url: `/events/#${e.id}`, text: `${e.date} · ${e.blurb}`, tags: e.type })),
    ...posts.map((p) => ({ kind: "Blog", title: p.data.title, url: `/blog/${p.id}/`, text: p.data.summary })),
    ...spotlights.map((s) => ({ kind: "Spotlight", title: s.name, url: `/spotlight/#${s.id}`, text: `${s.major} · ${s.bio}` })),
    ...board.map((b) => ({ kind: "Board", title: `${b.name}, ${b.role}`, url: `/board/${b.id}/`, text: b.bio })),
    ...projects.map((p) => ({ kind: "Project", title: p.name, url: `/projects/#${p.id}`, text: p.text, tags: p.stack.join(" ") })),
    ...resourceGroups.flatMap((g) => g.items.map((r) => ({ kind: "Resource", title: r.name, url: r.url, text: r.note, tags: `${r.topic} ${r.by || ""} ${g.title}` }))),
  ];
  return new Response(JSON.stringify(items), { headers: { "Content-Type": "application/json" } });
}
