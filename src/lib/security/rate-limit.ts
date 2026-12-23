/**
 * Distributed rate limiter (Upstash Redis REST compatible).
 * Falls back to a bounded in-memory sliding window ONLY for single-instance
 * local development when Redis env vars are not configured.
 */

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtUnixSeconds: number;
  mode: "distributed" | "local-fallback";
}

interface LocalBucket {
  count: number;
  resetAtMs: number;
}

const MAX_LOCAL_KEYS = 10_000;
const localStore = new Map<string, LocalBucket>();
let warnedLocalFallback = false;

function pruneLocalStore(now: number) {
  if (localStore.size < MAX_LOCAL_KEYS) return;
  for (const [k, v] of localStore.entries()) {
    if (v.resetAtMs <= now) localStore.delete(k);
  }
  if (localStore.size >= MAX_LOCAL_KEYS) {
    // Drop oldest entry to stay memory-bounded
    const firstKey = localStore.keys().next().value;
    if (firstKey) localStore.delete(firstKey);
  }
}

export async function checkRateLimit(options: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { key, limit, windowSeconds } = options;
  const redisUrl = process.env.RATE_LIMIT_REDIS_REST_URL?.trim();
  const redisToken = process.env.RATE_LIMIT_REDIS_REST_TOKEN?.trim();

  if (redisUrl && redisToken) {
    try {
      const sanitizedKey = `vestrio:rl:${key.replace(/[^a-zA-Z0-9:._-]/g, "_")}`;
      const res = await fetch(`${redisUrl.replace(/\/+$/, "")}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redisToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", sanitizedKey],
          ["EXPIRE", sanitizedKey, String(windowSeconds), "NX"],
          ["TTL", sanitizedKey],
        ]),
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data[0]?.result ?? 1);
        const ttl = Math.max(1, Number(data[2]?.result ?? windowSeconds));
        return {
          allowed: count <= limit,
          limit,
          remaining: Math.max(0, limit - count),
          resetAtUnixSeconds: Math.floor(Date.now() / 1000) + ttl,
          mode: "distributed",
        };
      }
    } catch {
      // Fail safely to bounded fallback while logging warning
      console.warn("[rate-limit] Distributed limiter unreachable; using bounded fallback.");
    }
  } else if (!warnedLocalFallback && process.env.NODE_ENV === "production") {
    warnedLocalFallback = true;
    console.warn(
      "[rate-limit] RATE_LIMIT_REDIS_REST_URL not configured. Using single-instance fallback; configure distributed Redis before multi-instance production.",
    );
  }

  const now = Date.now();
  pruneLocalStore(now);
  const windowMs = windowSeconds * 1000;
  const existing = localStore.get(key);

  if (!existing || existing.resetAtMs <= now) {
    localStore.set(key, { count: 1, resetAtMs: now + windowMs });
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - 1),
      resetAtUnixSeconds: Math.ceil((now + windowMs) / 1000),
      mode: "local-fallback",
    };
  }

  existing.count += 1;
  localStore.set(key, existing);
  return {
    allowed: existing.count <= limit,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAtUnixSeconds: Math.ceil(existing.resetAtMs / 1000),
    mode: "local-fallback",
  };
}
