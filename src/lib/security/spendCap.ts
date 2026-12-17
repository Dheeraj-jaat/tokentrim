import { Redis } from "@upstash/redis";

export const DEFAULT_DAILY_SPEND_CAP_USD = 2.0;
export const HARD_MAX_DAILY_SPEND_CAP_USD = 5.0;
const MICROS_PER_USD = 1_000_000;

export interface SpendCapStore {
  reserve(
    dayKey: string,
    estimatedMicros: number,
    capMicros: number
  ): Promise<{ allowed: boolean; spentMicros: number }>;
  reconcile(
    dayKey: string,
    reservedMicros: number,
    actualMicros: number
  ): Promise<number>;
  getSpent(dayKey: string): Promise<number>;
}

export interface SpendReservation {
  allowed: boolean;
  dayKey: string;
  reservedMicros: number;
  capMicros: number;
  spentAfterReserveMicros: number;
  reason?: "daily_cap_reached" | "spend_limiter_unavailable";
}

/**
 * Returns the daily LLM spend cap in integer micro-dollars, strictly clamped
 * to never exceed $5.00/day regardless of environment configuration.
 */
export function getDailySpendCapMicros(): number {
  const raw = process.env.LLM_DAILY_SPEND_CAP_USD;
  const parsed = raw ? Number(raw) : DEFAULT_DAILY_SPEND_CAP_USD;
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return Math.round(DEFAULT_DAILY_SPEND_CAP_USD * MICROS_PER_USD);
  }
  const clampedUsd = Math.min(HARD_MAX_DAILY_SPEND_CAP_USD, parsed);
  return Math.round(clampedUsd * MICROS_PER_USD);
}

export function getUtcDayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Atomic Lua script for Upstash Redis: reserves estimated cost only if
 * current_spend + estimated <= cap, preventing concurrent requests from bypassing.
 */
const RESERVE_LUA = `
local key = KEYS[1]
local est = tonumber(ARGV[1])
local cap = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])
local current = tonumber(redis.call("GET", key) or "0")
if (current + est) > cap then
  return {0, current}
end
local updated = redis.call("INCRBY", key, est)
redis.call("EXPIRE", key, ttl)
return {1, updated}
`;

const RECONCILE_LUA = `
local key = KEYS[1]
local delta = tonumber(ARGV[1])
local current = tonumber(redis.call("GET", key) or "0")
local next_val = current + delta
if next_val < 0 then
  next_val = 0
end
redis.call("SET", key, tostring(next_val), "EX", 172800)
return next_val
`;

export function createUpstashSpendStore(redis: Redis): SpendCapStore {
  const redisKey = (dayKey: string) => `tokentrim:llm_spend:${dayKey}`;

  return {
    async reserve(dayKey, estimatedMicros, capMicros) {
      const result = (await redis.eval(
        RESERVE_LUA,
        [redisKey(dayKey)],
        [String(estimatedMicros), String(capMicros), "172800"]
      )) as [number, number];
      return {
        allowed: Number(result[0]) === 1,
        spentMicros: Number(result[1]),
      };
    },
    async reconcile(dayKey, reservedMicros, actualMicros) {
      const delta = Math.round(actualMicros) - Math.round(reservedMicros);
      if (delta === 0) {
        return this.getSpent(dayKey);
      }
      const nextVal = (await redis.eval(
        RECONCILE_LUA,
        [redisKey(dayKey)],
        [String(delta)]
      )) as number;
      return Number(nextVal);
    },
    async getSpent(dayKey) {
      const val = await redis.get<number | string | null>(redisKey(dayKey));
      return val ? Number(val) : 0;
    },
  };
}

// Local dev/test in-memory atomic store
const memorySpendByDay = new Map<string, number>();

export const inMemorySpendStore: SpendCapStore = {
  async reserve(dayKey, estimatedMicros, capMicros) {
    const current = memorySpendByDay.get(dayKey) ?? 0;
    if (current + estimatedMicros > capMicros) {
      return { allowed: false, spentMicros: current };
    }
    const updated = current + estimatedMicros;
    memorySpendByDay.set(dayKey, updated);
    return { allowed: true, spentMicros: updated };
  },
  async reconcile(dayKey, reservedMicros, actualMicros) {
    const current = memorySpendByDay.get(dayKey) ?? 0;
    const nextVal = Math.max(0, current + (actualMicros - reservedMicros));
    memorySpendByDay.set(dayKey, nextVal);
    return nextVal;
  },
  async getSpent(dayKey) {
    return memorySpendByDay.get(dayKey) ?? 0;
  },
};

export function __resetSpendCapMemoryForTests(): void {
  memorySpendByDay.clear();
}

function getConfiguredSpendStore(): SpendCapStore | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    return createUpstashSpendStore(new Redis({ url, token }));
  }
  if (
    process.env.ALLOW_LOCAL_DEV_FALLBACK === "true" ||
    process.env.NODE_ENV === "test"
  ) {
    return inMemorySpendStore;
  }
  return null;
}

/**
 * Reserve a conservative estimated LLM call cost BEFORE calling the provider.
 * Fails closed whenever the spend limiter is unavailable or misconfigured.
 */
export async function reserveDailyLlmBudget(
  estimatedMaxMicros: number,
  customStore?: SpendCapStore
): Promise<SpendReservation> {
  const dayKey = getUtcDayKey();
  const capMicros = getDailySpendCapMicros();
  const store = customStore ?? getConfiguredSpendStore();

  if (!store) {
    return {
      allowed: false,
      dayKey,
      reservedMicros: 0,
      capMicros,
      spentAfterReserveMicros: 0,
      reason: "spend_limiter_unavailable",
    };
  }

  try {
    const res = await store.reserve(dayKey, estimatedMaxMicros, capMicros);
    if (!res.allowed) {
      return {
        allowed: false,
        dayKey,
        reservedMicros: 0,
        capMicros,
        spentAfterReserveMicros: res.spentMicros,
        reason: "daily_cap_reached",
      };
    }
    return {
      allowed: true,
      dayKey,
      reservedMicros: estimatedMaxMicros,
      capMicros,
      spentAfterReserveMicros: res.spentMicros,
    };
  } catch {
    return {
      allowed: false,
      dayKey,
      reservedMicros: 0,
      capMicros,
      spentAfterReserveMicros: 0,
      reason: "spend_limiter_unavailable",
    };
  }
}

export async function reconcileDailyLlmBudget(
  dayKey: string,
  reservedMicros: number,
  actualMicros: number,
  customStore?: SpendCapStore
): Promise<void> {
  const store = customStore ?? getConfiguredSpendStore();
  if (!store) return;
  try {
    await store.reconcile(dayKey, reservedMicros, actualMicros);
  } catch {
    // Never throw from post-call reconciliation; reservation remains conservative.
  }
}
