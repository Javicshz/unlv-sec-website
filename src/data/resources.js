/* resources.js: settings for the Resources page (Misli's resource hub).
   The resources themselves are in src/content/resources/ (one YAML file
   each, editable in the CMS at /admin/). Uploaded files (PDF guides,
   slides) live in public/uploads/ and are linked as /uploads/<file>. */

// Topics for the topic filter. Keep in sync with the CMS options in
// public/admin/config.yml.
export const topics = ["Getting started", "Web development", "Computer science", "AI and data", "Interviews and careers", "Open source"];

// Groups, in page order. `id` matches the `group` field of each resource.
export const resourceGroupInfo = [
  { id: "youtube", title: "YouTube channels and playlists", intro: "Free video courses and channels members actually watch." },
  { id: "books", title: "Books", intro: "Books our members return to. Many are in the UNLV Libraries catalog." },
  { id: "github", title: "GitHub repos", intro: "Open source repositories with roadmaps, practice and project ideas. Star the ones you use." },
  { id: "docs", title: "Guides, documents and courses", intro: "Reference docs, free courses and files to keep open while you work." },
];
