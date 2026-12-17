import { describe, expect, it } from "vitest";
import { MODEL_BY_ID, MODELS } from "@/data/models";
import { getCapabilityGrade } from "@/data/tiers";
import {
  analyzeLine,
  analyzeWorkload,
  computeTokenCostMicros,
  currentCostMicros,
  microsToUsd,
  type WorkloadLineInput,
} from "@/lib/engine";

function makeLine(overrides: Partial<WorkloadLineInput> = {}): WorkloadLineInput {
  return {
    id: "line-1",
    label: "Support Chat Bot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 4_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixSharePct: 50,
    batchableSharePct: 20,
    ...overrides,
  };
}

describe("Cost Engine — pure deterministic calculations", () => {
  it("computes hand-verified baseline monthly cost accurately in micro-dollars", () => {
    const astra = MODEL_BY_ID.get("gpt-6.3-astra")!;
    // 40,000 req * 2,500 input = 100M input tokens * $8/1M = $800
    // 40,000 req * 500 output = 20M output tokens * $40/1M = $800
    // Total = $1,600.00 = 1,600,000,000 micro-dollars
    const cost = currentCostMicros(astra, 40_000, 2_500, 500);
    expect(cost).toBe(1_600_000_000);
    expect(microsToUsd(cost)).toBe(1600);
  });

  it("handles float-risk token fractions without drift using BigInt micro-dollars", () => {
    // 333 requests * 777 tokens = 258,741 tokens at $0.10/1M = $0.0258741 = 25,874 micro-dollars
    const micros = computeTokenCostMicros(333 * 777, 0.1);
    expect(micros).toBe(25_874);
  });

  it("respects 'must_stay_frontier' and never downgrades below frontier grade", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra",
      taskType: "code",
      qualityRequirement: "must_stay_frontier",
    });
    const res = analyzeLine(line);
    const recGrade = getCapabilityGrade(res.recommendedPrimaryModelId, "code");
    expect(recGrade).toBe("frontier");
    // Must stay frontier forbids routing to smaller non-frontier models
    const routingLever = res.levers.find((l) => l.key === "routing")!;
    expect(routingLever.savingsMicros).toBe(0);
    expect(res.routingEasyModelId).toBeNull();
  });

  it("respects allowCrossProvider=false by keeping recommendations within the same provider", () => {
    const line = makeLine({
      provider: "anthropic",
      modelId: "claude-opus-5-5",
      taskType: "chat",
      qualityRequirement: "good_enough",
    });
    const res = analyzeLine(line, { allowCrossProvider: false });
    expect(res.recommendedPrimaryProvider).toBe("anthropic");
    if (res.routingEasyModelId) {
      expect(MODEL_BY_ID.get(res.routingEasyModelId)?.provider).toBe("anthropic");
    }
  });

  it("calculates prompt caching for supported provider vs zero for unsupported provider", () => {
    // Anthropic Sonnet 5.5 supports caching (min 1,024 prefix tokens); Groq Llama 3.3 70B does not.
    const anthropicLine = makeLine({
      provider: "anthropic",
      modelId: "claude-sonnet-5-5",
      avgInputTokens: 4_000,
      repeatedPrefixSharePct: 75, // 3,000 prefix tokens >= 1,024
      batchableSharePct: 0,
      qualityRequirement: "must_stay_frontier",
      taskType: "code",
    });
    const resCached = analyzeLine(anthropicLine, {
      allowCrossProvider: false,
      includeCommittedDiscount: false,
    });
    const cacheLever = resCached.levers.find((l) => l.key === "caching")!;
    expect(cacheLever.savingsMicros).toBeGreaterThan(0);

    // Groq 70B has no prompt caching
    const groqLine = makeLine({
      provider: "groq",
      modelId: "llama-3.3-70b-versatile",
      avgInputTokens: 4_000,
      repeatedPrefixSharePct: 75,
      batchableSharePct: 0,
      qualityRequirement: "good_enough",
      taskType: "classification",
    });
    const resGroq = analyzeLine(groqLine, {
      allowCrossProvider: false,
      includeCommittedDiscount: false,
    });
    // Even if downgraded to llama-4-scout / 8b on Groq, Groq has no prompt caching
    const groqCacheLever = resGroq.levers.find((l) => l.key === "caching")!;
    expect(groqCacheLever.savingsMicros).toBe(0);
  });

  it("enforces provider minimum prefix token thresholds for prompt caching", () => {
    // Gemini 4 Carbon requires 4,096 prefix tokens minimum.
    // 2,000 input * 50% = 1,000 prefix tokens (< 4,096) => caching savings must be 0.
    const line = makeLine({
      provider: "google",
      modelId: "gemini-4-carbon",
      avgInputTokens: 2_000,
      avgOutputTokens: 200,
      repeatedPrefixSharePct: 50,
      batchableSharePct: 0,
      qualityRequirement: "must_stay_frontier",
      taskType: "agentic",
    });
    const res = analyzeLine(line, {
      allowCrossProvider: false,
      includeCommittedDiscount: false,
    });
    const cacheLever = res.levers.find((l) => l.key === "caching")!;
    expect(cacheLever.savingsMicros).toBe(0);
    expect(cacheLever.detail).toContain("4,096");
  });

  it("applies batch discount cleanly and handles Together AI without batch API", () => {
    const groqBatchLine = makeLine({
      provider: "groq",
      modelId: "llama-3.1-8b-instant",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 250,
      taskType: "classification",
      qualityRequirement: "cheapest_works",
      repeatedPrefixSharePct: 0,
      batchableSharePct: 100,
    });
    const res = analyzeLine(groqBatchLine, {
      allowCrossProvider: false,
      includeCommittedDiscount: false,
    });
    // Baseline: 1B input * $0.05/1M = $50 + 250M output * $0.08/1M = $20 => $70
    // 100% batch at 50% off => $35 savings
    expect(res.currentMonthlyCostUsd).toBe(70);
    const batchLever = res.levers.find((l) => l.key === "batch")!;
    expect(batchLever.savingsUsd).toBe(35);

    const togetherNoBatch = makeLine({
      provider: "together",
      modelId: "meta-llama/Llama-3.1-8B-Instruct-Turbo",
      taskType: "classification",
      qualityRequirement: "cheapest_works",
      repeatedPrefixSharePct: 0,
      batchableSharePct: 100,
    });
    const resTogether = analyzeLine(togetherNoBatch, {
      allowCrossProvider: false,
      includeCommittedDiscount: false,
    });
    const togetherBatch = resTogether.levers.find((l) => l.key === "batch")!;
    expect(togetherBatch.savingsMicros).toBe(0);
  });

  it("PROVES levers are never double-counted and per-lever savings sum EXACTLY to total savings", () => {
    // Line starts on expensive gpt-6.3-astra with 80% repeated prefix & 60% batchable.
    // Downgrade replaces Astra with a much cheaper model; caching & batch MUST be computed
    // on the replacement model(s), never on Astra's $8/$40 price.
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 200_000,
      avgInputTokens: 6_000,
      avgOutputTokens: 800,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixSharePct: 80,
      batchableSharePct: 60,
    });

    const res = analyzeLine(line);
    const leverSum = res.levers.reduce((sum, l) => sum + l.savingsMicros, 0);

    // Exact integer equality
    expect(leverSum).toBe(res.totalSavingsMicros);
    expect(res.currentMonthlyCostMicros - res.optimizedMonthlyCostMicros).toBe(
      res.totalSavingsMicros
    );

    // Total savings must remain strictly less than baseline cost
    expect(res.totalSavingsMicros).toBeLessThan(res.currentMonthlyCostMicros);

    // Verify caching savings did NOT exceed the post-downgrade+routing cost!
    const downgradeSav = res.levers.find((l) => l.key === "downgrade")!.savingsMicros;
    const routingSav = res.levers.find((l) => l.key === "routing")!.savingsMicros;
    const cachingSav = res.levers.find((l) => l.key === "caching")!.savingsMicros;
    const remainingAfterRouting =
      res.currentMonthlyCostMicros - downgradeSav - routingSav;
    expect(cachingSav).toBeLessThanOrEqual(remainingAfterRouting);

    // Specifically: on gpt-6.3-astra alone, 80% prefix caching would be > $5,000/mo,
    // which is impossible after downgrading to a sub-$0.50/1M model.
    expect(cachingSav).toBeLessThan(remainingAfterRouting);
  });

  it("produces honest low-savings (< $50/mo) and zero-downgrade state for already-efficient small workloads", () => {
    const line = makeLine({
      provider: "groq",
      modelId: "llama-3.1-8b-instant",
      requestsPerMonth: 50_000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: "classification",
      qualityRequirement: "cheapest_works",
      repeatedPrefixSharePct: 0,
      batchableSharePct: 0,
    });
    const report = analyzeWorkload({ lines: [line] });
    expect(report.ctaTier).toBe("low_savings");
    expect(report.monthlySavingsUsd).toBeLessThan(50);
    expect(report.lines[0].levers.find((l) => l.key === "downgrade")!.savingsMicros).toBe(
      0
    );
  });

  it("triggers high_savings CTA tier when monthly savings exceed $1,000/mo", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 250_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 600,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixSharePct: 50,
      batchableSharePct: 40,
    });
    const report = analyzeWorkload({ lines: [line] });
    expect(report.monthlySavingsUsd).toBeGreaterThan(1000);
    expect(report.ctaTier).toBe("high_savings");
  });

  it("aggregates multi-line workloads accurately and reconciles totals", () => {
    const report = analyzeWorkload({
      lines: [
        makeLine({
          id: "l1",
          label: "Support Chat",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 40_000,
          avgInputTokens: 3_000,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
        }),
        makeLine({
          id: "l2",
          label: "Ticket Tagging",
          provider: "anthropic",
          modelId: "claude-sonnet-5-5",
          requestsPerMonth: 200_000,
          avgInputTokens: 800,
          avgOutputTokens: 80,
          taskType: "classification",
          qualityRequirement: "cheapest_works",
          repeatedPrefixSharePct: 30,
          batchableSharePct: 100,
        }),
      ],
    });

    const lineBaselineSum = report.lines.reduce(
      (s, l) => s + l.currentMonthlyCostMicros,
      0
    );
    const lineOptSum = report.lines.reduce(
      (s, l) => s + l.optimizedMonthlyCostMicros,
      0
    );
    const leverTotalsSum = report.leverTotals.reduce(
      (s, l) => s + l.savingsMicros,
      0
    );

    expect(report.currentMonthlyCostMicros).toBe(lineBaselineSum);
    expect(report.optimizedMonthlyCostMicros).toBe(lineOptSum);
    expect(report.totalMonthlySavingsMicros).toBe(lineBaselineSum - lineOptSum);
    expect(leverTotalsSum).toBe(report.totalMonthlySavingsMicros);
    expect(report.scenarios.conservativeSavingsUsd).toBeLessThanOrEqual(
      report.scenarios.baseSavingsUsd
    );
    expect(report.scenarios.baseSavingsUsd).toBeLessThanOrEqual(
      report.scenarios.optimisticSavingsUsd
    );
  });

  it("rejects retired or unknown models without fabricating savings", () => {
    const retired = analyzeLine(
      makeLine({ provider: "deepseek", modelId: "deepseek-chat" })
    );
    expect(retired.status).toBe("retired_model");
    expect(retired.totalSavingsMicros).toBe(0);
    expect(retired.recommendedPrimaryModelId).toBe("deepseek-flash");

    const unknown = analyzeLine(
      makeLine({ provider: "openai", modelId: "non-existent-model-99" })
    );
    expect(unknown.status).toBe("unknown_model");
    expect(unknown.totalSavingsMicros).toBe(0);
  });

  it("returns up to 3 valid candidate model options per line with deterministic trade-offs", () => {
    const res = analyzeLine(makeLine());
    expect(res.topThreeModels.length).toBeGreaterThanOrEqual(1);
    expect(res.topThreeModels.length).toBeLessThanOrEqual(3);
    for (const opt of res.topThreeModels) {
      expect(opt.tradeoff.length).toBeGreaterThan(10);
      expect(opt.monthlyCostMicros).toBeGreaterThanOrEqual(0);
    }
  });

  it("both routing candidates strictly satisfy the chosen quality requirement", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra",
      taskType: "classification",
      qualityRequirement: "good_enough",
    });
    const res = analyzeLine(line);
    const primaryGrade = getCapabilityGrade(
      res.recommendedPrimaryModelId,
      "classification"
    );
    expect(["frontier", "good_enough"]).toContain(primaryGrade);
    if (res.routingEasyModelId) {
      const easyGrade = getCapabilityGrade(
        res.routingEasyModelId,
        "classification"
      );
      expect(["frontier", "good_enough"]).toContain(easyGrade);
    }
  });

  it("property invariant: across active models, tasks, and qualities, savings never exceed baseline and no lever is negative", () => {
    const tasks = [
      "chat",
      "classification",
      "summarisation",
      "code",
      "rag",
      "agentic",
    ] as const;
    const qualities = [
      "must_stay_frontier",
      "good_enough",
      "cheapest_works",
    ] as const;

    for (const model of MODELS.filter((m) => m.status === "active")) {
      for (const taskType of tasks) {
        for (const qualityRequirement of qualities) {
          const res = analyzeLine(
            makeLine({
              provider: model.provider,
              modelId: model.id,
              taskType,
              qualityRequirement,
              requestsPerMonth: 50_000,
              avgInputTokens: 5_000,
              avgOutputTokens: 500,
              repeatedPrefixSharePct: 60,
              batchableSharePct: 50,
            })
          );
          expect(res.optimizedMonthlyCostMicros).toBeGreaterThanOrEqual(0);
          expect(res.totalSavingsMicros).toBeGreaterThanOrEqual(0);
          expect(res.totalSavingsMicros).toBeLessThanOrEqual(
            res.currentMonthlyCostMicros
          );
          for (const lv of res.levers) {
            expect(lv.savingsMicros).toBeGreaterThanOrEqual(0);
          }
          const leverSum = res.levers.reduce((s, l) => s + l.savingsMicros, 0);
          expect(leverSum).toBe(res.totalSavingsMicros);
        }
      }
    }
  });
});
