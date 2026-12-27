// entry-cloudflare.ts: runs the API on Cloudflare Workers.
// Deploy with `npx wrangler deploy` from the api/ folder (see wrangler.toml).
// Set secrets with `npx wrangler secret put RESEND_API_KEY` and so on.
import { createApp } from "./app.ts";

// Cloudflare sets CF-Connecting-IP itself; visitors cannot override it.
export default createApp({ clientIp: (c) => c.req.header("CF-Connecting-IP") });
