// content.js: reads the content collections (src/content/) and returns
// plain, sorted lists for pages. Pages call these instead of touching
// the collections directly, so sorting rules live in one place.
import { getCollection } from "astro:content";
import { resourceGroupInfo } from "../data/resources.js";

const flat = (entries) => entries.map((e) => ({ id: e.id, ...e.data }));
const byOrder = (a, b) => a.order - b.order || a.name.localeCompare(b.name);

/** Events, soonest first */
export const getEvents = async () => flat(await getCollection("events")).sort((a, b) => a.date.localeCompare(b.date));
/** Board, by the "order" number */
export const getBoard = async () => flat(await getCollection("board")).sort(byOrder);
/** Projects, by the "order" number */
export const getProjects = async () => flat(await getCollection("projects")).sort(byOrder);
/** News, newest first */
export const getNews = async () => flat(await getCollection("news")).sort((a, b) => b.date.localeCompare(a.date));
/** Resources grouped like the page shows them: [{ id, title, intro, items }] */
export const getResourceGroups = async () => {
  // An uploaded file is used when the Link field is empty.
  const items = flat(await getCollection("resources")).map((r) => ({ ...r, url: r.url || r.file })).sort(byOrder);
  return resourceGroupInfo.map((g) => ({ ...g, items: items.filter((r) => r.group === g.id) }));
};
/** Blog posts, newest first (each keeps its entry for render()) */
export const getPosts = async () => (await getCollection("posts")).sort((a, b) => b.data.date.localeCompare(a.data.date));
/** Member spotlights, newest first: [0] is the current one */
export const getSpotlights = async () => flat(await getCollection("spotlights")).sort((a, b) => b.date.localeCompare(a.date));
/** Approved guestbook entries, newest first */
export const getGuestbook = async () => flat(await getCollection("guestbook")).sort((a, b) => b.date.localeCompare(a.date));
