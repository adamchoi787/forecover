/**
 * Fixed-window rate limiter for the AI route, so the public endpoint can't be used
 * to run up the Kimi bill. State is in memory, so each server instance counts on its
 * own: it caps abuse of a demo deployment rather than enforcing an exact quota.
 */

export interface Limit {
  /** Requests allowed per window. */
  max: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimiter {
  /** Counts one request for `key`. Returns 0 if allowed, else seconds until it would be. */
  hit(key: string, now?: number): number;
}

export function createRateLimiter(limits: Limit[], maxKeys = 10_000): RateLimiter {
  const buckets = limits.map(() => new Map<string, Bucket>());

  const prune = (map: Map<string, Bucket>, now: number) => {
    for (const [k, b] of map) if (b.resetAt <= now) map.delete(k);
    // Still full of live keys: drop the oldest so memory stays bounded.
    while (map.size >= maxKeys) map.delete(map.keys().next().value as string);
  };

  return {
    hit(key, now = Date.now()) {
      const current = limits.map((limit, i) => {
        const map = buckets[i];
        let b = map.get(key);
        if (!b || b.resetAt <= now) {
          if (!b && map.size >= maxKeys) prune(map, now);
          b = { count: 0, resetAt: now + limit.windowMs };
          map.set(key, b);
        }
        return { limit, b };
      });

      const blocked = current.filter(({ limit, b }) => b.count >= limit.max);
      if (blocked.length) {
        return Math.max(1, Math.ceil(Math.max(...blocked.map(({ b }) => b.resetAt - now)) / 1000));
      }
      for (const { b } of current) b.count++;
      return 0;
    },
  };
}

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Per visitor: a demo run makes a handful of calls, so these leave plenty of room. */
export const perClient = createRateLimiter([
  { max: num(process.env.AI_RATE_PER_MINUTE, 15), windowMs: MINUTE },
  { max: num(process.env.AI_RATE_PER_DAY, 150), windowMs: DAY },
]);

/** Across all visitors on this instance: a ceiling on daily spend. */
export const globalLimit = createRateLimiter([{ max: num(process.env.AI_RATE_GLOBAL_PER_DAY, 1000), windowMs: DAY }]);

/** Best-effort client id from the proxy headers Vercel sets. */
export function clientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || "unknown";
}
