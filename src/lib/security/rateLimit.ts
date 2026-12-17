import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitScope = "intake" | "leads" | "reports" | "spotcheck";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
  mode: "upstash" | "local_fallback" | "fail_closed";
  reason?: string;
}

const SCOPE_CONFIG: Record<RateLimitScope, { maxRequests: number; windowMs: number }> = {
  intake: { maxRequests: 10, windowMs: 10 * 60 * 1000 },
  leads: { maxRequests: 15, windowMs: 10 * 60 * 1000 },
  reports: { maxRequests: 30, windowMs: 10 * 60 * 1000 },
  spotcheck: { maxRequests: 5, windowMs: 10 * 60 * 1000 },
};

// In-memory sliding window for local dev/tests ONLY
const memoryBuckets = new Map<string, number[]>();

let cachedRedis: Redis | null | undefined;
const cachedLimiters = new Map<RateLimitScope, Ratelimit>();

function getRedisClient(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    cachedRedis = null;
    return null;
  }
  cachedRedis = new Redis({ url, token });
  return cachedRedis;
}

function isLocalFallbackAllowed(): boolean {
  return (
    process.env.ALLOW_LOCAL_DEV_FALLBACK === "true" ||
    process.env.NODE_ENV === "test"
  );
}

export async function checkRateLimit(
  scope: RateLimitScope,
  clientKey: string,
  options: { failClosedOnUnavailable?: boolean } = {}
): Promise<RateLimitResult> {
  const cfg = SCOPE_CONFIG[scope];
  const redis = getRedisClient();

  if (redis) {
    try {
      let limiter = cachedLimiters.get(scope);
      if (!limiter) {
        limiter = new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(
            cfg.maxRequests,
            `${Math.round(cfg.windowMs / 1000)} s`
          ),
          prefix: `tokentrim:rl:${scope}`,
        });
        cachedLimiters.set(scope, limiter);
      }
      const res = await limiter.limit(clientKey);
      return {
        allowed: res.success,
        remaining: res.remaining,
        resetAtMs: res.reset,
        mode: "upstash",
        reason: res.success ? undefined : "rate_limited",
      };
    } catch {
      if (options.failClosedOnUnavailable) {
        return {
          allowed: false,
          remaining: 0,
          resetAtMs: Date.now() + 60_000,
          mode: "fail_closed",
          reason: "rate_limiter_unavailable",
        };
      }
    }
  }

  if (!isLocalFallbackAllowed()) {
    if (options.failClosedOnUnavailable) {
      return {
        allowed: false,
        remaining: 0,
        resetAtMs: Date.now() + 60_000,
        mode: "fail_closed",
        reason: "rate_limiter_unconfigured",
      };
    }
  }

  const now = Date.now();
  const bucketKey = `${scope}:${clientKey}`;
  const cutoff = now - cfg.windowMs;
  const timestamps = (memoryBuckets.get(bucketKey) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= cfg.maxRequests) {
    const oldest = timestamps[0] ?? now;
    memoryBuckets.set(bucketKey, timestamps);
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: oldest + cfg.windowMs,
      mode: "local_fallback",
      reason: "rate_limited",
    };
  }

  timestamps.push(now);
  memoryBuckets.set(bucketKey, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, cfg.maxRequests - timestamps.length),
    resetAtMs: now + cfg.windowMs,
    mode: "local_fallback",
  };
}

export function __resetRateLimitMemoryForTests(): void {
  memoryBuckets.clear();
}
