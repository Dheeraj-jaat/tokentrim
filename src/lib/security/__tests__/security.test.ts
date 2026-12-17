import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { analyzeWorkload } from "@/lib/engine";
import {
  __resetSpendCapMemoryForTests,
  getDailySpendCapMicros,
  getUtcDayKey,
  inMemorySpendStore,
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
  type SpendCapStore,
} from "@/lib/security/spendCap";
import { toPublicReport, type StoredReportRecord } from "@/lib/storage/types";
import { createLeadSchema } from "@/lib/validation/leads";

describe("Security — Spend Cap, Public Sanitization, and Lead Validation", () => {
  beforeEach(() => {
    __resetSpendCapMemoryForTests();
  });

  afterEach(() => {
    delete process.env.LLM_DAILY_SPEND_CAP_USD;
  });

  it("hard-clamps daily LLM spend cap to <= $5.00/day regardless of env var", () => {
    process.env.LLM_DAILY_SPEND_CAP_USD = "500";
    expect(getDailySpendCapMicros()).toBe(5_000_000);

    process.env.LLM_DAILY_SPEND_CAP_USD = "-10";
    expect(getDailySpendCapMicros()).toBe(2_000_000); // falls back to $2 default
  });

  it("prevents concurrent reservations from bypassing the daily spend cap", async () => {
    process.env.LLM_DAILY_SPEND_CAP_USD = "0.02"; // 20,000 micros
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        reserveDailyLlmBudget(5_000, inMemorySpendStore)
      )
    );
    const allowedCount = results.filter((r) => r.allowed).length;
    const blockedCount = results.filter((r) => !r.allowed).length;
    expect(allowedCount).toBe(4); // 4 * 5,000 = 20,000
    expect(blockedCount).toBe(6);
  });

  it("fails closed when spend limiter store throws or is unavailable", async () => {
    const brokenStore: SpendCapStore = {
      async reserve() {
        throw new Error("Redis connection refused");
      },
      async reconcile() {
        return 0;
      },
      async getSpent() {
        return 0;
      },
    };
    const res = await reserveDailyLlmBudget(5_000, brokenStore);
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe("spend_limiter_unavailable");
  });

  it("reconciles unused reserved budget accurately after LLM call", async () => {
    process.env.LLM_DAILY_SPEND_CAP_USD = "1.00";
    const r = await reserveDailyLlmBudget(5_000, inMemorySpendStore);
    expect(r.allowed).toBe(true);
    await reconcileDailyLlmBudget(
      r.dayKey,
      r.reservedMicros,
      1_200,
      inMemorySpendStore
    );
    const spent = await inMemorySpendStore.getSpent(getUtcDayKey());
    expect(spent).toBe(1_200);
  });

  it("strips any PII/extra fields in public report projection", () => {
    const workload = {
      lines: [
        {
          id: "l1",
          label: "Support Chat",
          provider: "openai" as const,
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 40_000,
          avgInputTokens: 2_000,
          avgOutputTokens: 300,
          taskType: "chat" as const,
          qualityRequirement: "good_enough" as const,
          repeatedPrefixSharePct: 50,
          batchableSharePct: 0,
        },
      ],
    };
    const report = analyzeWorkload(workload);
    const storedWithExtraPii = {
      id: "abc1234567890xyz",
      workload,
      report,
      assumptions: report.assumptions,
      pricesVersion: report.catalogVersion,
      monthlySavingsUsd: report.monthlySavingsUsd,
      createdAtIso: report.analyzedAtIso,
      email: "founder@secretcorp.com",
      company: "SecretCorp Inc.",
      clientIp: "203.0.113.42",
    } as StoredReportRecord & Record<string, unknown>;

    const pub = toPublicReport(storedWithExtraPii) as unknown as Record<string, unknown>;
    expect(pub.email).toBeUndefined();
    expect(pub.company).toBeUndefined();
    expect(pub.clientIp).toBeUndefined();
    expect(JSON.stringify(pub)).not.toContain("founder@secretcorp.com");
    expect(JSON.stringify(pub)).not.toContain("SecretCorp");
    expect(pub.id).toBe("abc1234567890xyz");
  });

  it("validates lead capture schema and requires explicit consent", () => {
    const missingConsent = createLeadSchema.safeParse({
      reportId: "abc1234567890xyz",
      email: "dev@company.com",
      consent: false,
    });
    expect(missingConsent.success).toBe(false);

    const valid = createLeadSchema.safeParse({
      reportId: "abc1234567890xyz",
      email: "Dev@Company.com",
      company: "Acme",
      role: "CTO",
      spendBand: "2500_10000",
      leadType: "meterline_call",
      consent: true,
      website: "",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("dev@company.com");
    }
  });
});
