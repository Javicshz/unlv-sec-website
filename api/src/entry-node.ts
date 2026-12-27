// entry-node.ts: runs the API as a normal Node server (any VPS, Docker,
// Render, Fly.io, EC2, or local development).
//   node api/src/entry-node.ts      (Node 22.18+ runs TypeScript directly)
// Settings come from environment variables (see .env.example).
// Put it behind a reverse proxy (nginx, Caddy) that serves the site and
// forwards /api to this port over HTTPS. Behind that proxy, set
// TRUST_PROXY=true so the visitor IP is read from the hop the proxy added.
import { serve } from "@hono/node-server";
import { getConnInfo } from "@hono/node-server/conninfo";
import { createApp } from "./app.ts";

const trustProxy = process.env.TRUST_PROXY === "true";
const app = createApp({
  clientIp: (c) =>
    trustProxy
      ? c.req.header("X-Forwarded-For")?.split(",").pop()?.trim() // last hop = added by our proxy
      : getConnInfo(c).remote.address,
});

const port = Number(process.env.PORT || 8787);
serve({ fetch: app.fetch, port });
console.log(`SEC API listening on http://localhost:${port}/api/health`);
