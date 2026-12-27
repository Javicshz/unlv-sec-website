// rate-limit.ts: stops one visitor from flooding a form.
// Fixed window: at most `limit` requests per `windowMs` per key (IP + route).
//
// Note: memory lives in one server instance, so on Cloudflare or Lambda
// (many instances) each instance counts separately. That still blunts
// floods. For a hard global limit, add a Cloudflare rate limiting rule
// (WAF) or AWS WAF rate-based rule in front of the API.

export function createLimiter(limit: number, windowMs: number, maxKeys = 10_000) {
  const hits = new Map<string, { count: number; reset: number }>();
  let lastSweep = 0;
  return function allow(key: string, now = Date.now()): boolean {
    const entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      if (!entry && hits.size >= maxKeys) {
        // Memory is capped. Clear expired keys at most once a minute, and
        // if it is still full, turn new visitors away until it frees up.
        if (now - lastSweep > 60_000) {
          lastSweep = now;
          for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
        }
        if (hits.size >= maxKeys) return false;
      }
      hits.set(key, { count: 1, reset: now + windowMs });
      return true;
    }
    entry.count++;
    return entry.count <= limit;
  };
}
