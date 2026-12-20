/**
 * Small in-memory fixed-window rate limiter.
 *
 * Good enough for a single long-running Node server and as a cheap baseline on
 * serverless (each instance keeps its own counters, so it's not a global limit).
 * For a hard multi-instance limit, back this with Redis/KV.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastPrune = 0;

function prune(now: number) {
  if (now - lastPrune < 60_000 || buckets.size < 1000) return;
  lastPrune = now;
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}

export type RateLimit = { limit: number; windowMs: number };

/** Returns null when allowed, or retry-after seconds when limited. */
export function rateLimit(key: string, { limit, windowMs }: RateLimit): number | null {
  const now = Date.now();
  prune(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  if (bucket.count >= limit) return Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  bucket.count += 1;
  return null;
}

/** Best-effort client IP for rate limiting (trusts the first forwarded address). */
export function clientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimitResponse(retryAfter: number, headers: Record<string, string> = {}) {
  return Response.json(
    { error: "too_many_requests", error_description: "Too many requests. Try again later." },
    {
      status: 429,
      headers: { ...headers, "Retry-After": String(retryAfter), "Cache-Control": "no-store" },
    }
  );
}
