// events.ics.js: builds /events.ics, a calendar feed of every SEC event.
// People can subscribe to it once and get new events automatically.
import { getEvents } from "../lib/content.js";
import { calendar } from "../lib/ics.js";

export async function GET({ site }) {
  const events = await getEvents();
  return new Response(calendar(events, site?.toString().replace(/\/$/, "")), {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
}
