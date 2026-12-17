import {
  MODEL_BY_ID,
  MODELS,
  PRICING_CATALOG_VERSION,
  type ModelSpec,
} from "@/data/models";
import {
  getCapabilityGrade,
  meetsQualityRequirement,
  QUALITY_REQUIREMENT_LABELS,
  ROUTING_POLICY_BY_TASK,
  TASK_TYPE_LABELS,
} from "@/data/tiers";
import {
  computeTokenCostMicros,
  formatUsd,
  microsToUsd,
  scaleMicros,
} from "./money";
import type {
  EngineAssumptions,
  LeverContribution,
  LeverKey,
  LineAnalysisResult,
  ModelOptionSummary,
  WorkloadInput,
  WorkloadLineInput,
  WorkloadOptions,
  WorkloadReport,
} from "./types";

export const METERLINE_COMMITTED_DISCOUNT_PCT = 20;
export const BASE_CACHE_HIT_RATE_LONG_TTL = 0.8;
export const BASE_CACHE_HIT_RATE_SHORT_TTL = 0.75;

const LEVER_LABELS: Record<LeverKey, string> = {
  downgrade: "Model Downgrade",
  routing: "Smart Routing",
  caching: "Prompt Caching",
  batch: "Batch / Off-Peak",
  committed: "Meterline Committed (-20%)",
};

interface Cohort {
  model: ModelSpec;
  sharePct: number;
  requests: number;
}

interface CohortCostBreakdown {
  model: ModelSpec;
  requests: number;
  totalMicros: number;
  cachedPrefixMicros: number;
  uncachedInputMicros: number;
  outputMicros: number;
  cacheApplied: boolean;
  cacheReason: string;
}

interface ScenarioOverrides {
  cacheHitRateScale: number; // e.g., 0.75 conservative, 1.0 base, 1.15 optimistic
  routingShareScale: number; // e.g., 0.7 conservative, 1.0 base, 1.2 optimistic
  includeCommitted: boolean;
}

export function currentCostMicros(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const totalInputTokens = requestsPerMonth * avgInputTokens;
  const totalOutputTokens = requestsPerMonth * avgOutputTokens;
  return (
    computeTokenCostMicros(totalInputTokens, model.inputPriceUsdPer1M) +
    computeTokenCostMicros(totalOutputTokens, model.outputPriceUsdPer1M)
  );
}

function getCandidateModels(
  line: WorkloadLineInput,
  currentModel: ModelSpec,
  allowCrossProvider: boolean
): ModelSpec[] {
  return MODELS.filter((m) => {
    if (m.status !== "active" || !m.verifiedPrice) return false;
    if (!allowCrossProvider && m.provider !== currentModel.provider) return false;
    if (line.avgInputTokens > m.contextWindow) return false;
    return meetsQualityRequirement(m.id, line.taskType, line.qualityRequirement);
  });
}

export function downgradeOptions(
  line: WorkloadLineInput,
  currentModel: ModelSpec,
  allowCrossProvider: boolean
): {
  primaryModel: ModelSpec;
  candidatesSorted: ModelSpec[];
} {
  const candidates = getCandidateModels(line, currentModel, allowCrossProvider);

  const sorted = [...candidates].sort((a, b) => {
    const costA = currentCostMicros(
      a,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const costB = currentCostMicros(
      b,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    if (costA !== costB) return costA - costB;
    return a.id.localeCompare(b.id);
  });

  const currentCost = currentCostMicros(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // For "good_enough", prefer a qualifying non-small model as the primary workhorse
  // (leaving the easy slice for Smart Routing to a qualifying small model), unless
  // the user is already on a small model or no qualifying mid/flagship model is cheaper.
  let chosen = currentModel;
  if (line.qualityRequirement === "good_enough") {
    const nonSmallCheaper = sorted.find(
      (m) =>
        m.sizeTier !== "small" &&
        currentCostMicros(
          m,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        ) < currentCost
    );
    if (nonSmallCheaper) {
      chosen = nonSmallCheaper;
    } else if (
      sorted[0] &&
      currentCostMicros(
        sorted[0],
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ) < currentCost
    ) {
      chosen = sorted[0];
    }
  } else {
    const cheapest = sorted[0];
    if (
      cheapest &&
      currentCostMicros(
        cheapest,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ) < currentCost
    ) {
      chosen = cheapest;
    }
  }

  return {
    primaryModel: chosen,
    candidatesSorted: sorted,
  };
}

export function routingSavings(
  line: WorkloadLineInput,
  primaryModel: ModelSpec,
  candidatesSorted: ModelSpec[],
  routingShareScale = 1.0
): {
  cohorts: Cohort[];
  easyModel: ModelSpec | null;
  easySharePct: number;
  costAfterRoutingMicros: number;
  savingsMicros: number;
  detail: string;
} {
  const costBefore = currentCostMicros(
    primaryModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Must stay frontier: never route to non-frontier; cheapest_works already moved 100%.
  if (line.qualityRequirement !== "good_enough") {
    return {
      cohorts: [{ model: primaryModel, sharePct: 100, requests: line.requestsPerMonth }],
      easyModel: null,
      easySharePct: 0,
      costAfterRoutingMicros: costBefore,
      savingsMicros: 0,
      detail:
        line.qualityRequirement === "must_stay_frontier"
          ? "Disabled: 'Must stay frontier' forbids routing traffic to smaller non-frontier models."
          : "Not needed: 100% of traffic already downgraded to the cheapest qualifying model.",
    };
  }

  // Only route easy traffic to a strictly cheaper qualifying model (typically small tier)
  const primaryMonthlyCost = costBefore;
  const cheaperTarget = candidatesSorted.find((m) => {
    if (m.id === primaryModel.id) return false;
    const targetMonthlyCost = currentCostMicros(
      m,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    return targetMonthlyCost < primaryMonthlyCost;
  });

  if (!cheaperTarget) {
    return {
      cohorts: [{ model: primaryModel, sharePct: 100, requests: line.requestsPerMonth }],
      easyModel: null,
      easySharePct: 0,
      costAfterRoutingMicros: costBefore,
      savingsMicros: 0,
      detail: "Already on the cheapest qualifying model for this task and quality tier.",
    };
  }

  const policy = ROUTING_POLICY_BY_TASK[line.taskType];
  const rawSharePct = Math.round(policy.easySharePct * routingShareScale);
  const easySharePct = Math.max(0, Math.min(65, rawSharePct));
  const easyRequests = Math.round((line.requestsPerMonth * easySharePct) / 100);
  const primaryRequests = line.requestsPerMonth - easyRequests;

  if (easyRequests <= 0) {
    return {
      cohorts: [{ model: primaryModel, sharePct: 100, requests: line.requestsPerMonth }],
      easyModel: null,
      easySharePct: 0,
      costAfterRoutingMicros: costBefore,
      savingsMicros: 0,
      detail: "Request volume too small for split routing.",
    };
  }

  const primaryCohortCost = currentCostMicros(
    primaryModel,
    primaryRequests,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const easyCohortCost = currentCostMicros(
    cheaperTarget,
    easyRequests,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const costAfter = primaryCohortCost + easyCohortCost;
  const savings = Math.max(0, costBefore - costAfter);

  if (savings === 0) {
    return {
      cohorts: [{ model: primaryModel, sharePct: 100, requests: line.requestsPerMonth }],
      easyModel: null,
      easySharePct: 0,
      costAfterRoutingMicros: costBefore,
      savingsMicros: 0,
      detail: "Routing target did not reduce monthly cost.",
    };
  }

  return {
    cohorts: [
      { model: primaryModel, sharePct: 100 - easySharePct, requests: primaryRequests },
      { model: cheaperTarget, sharePct: easySharePct, requests: easyRequests },
    ],
    easyModel: cheaperTarget,
    easySharePct,
    costAfterRoutingMicros: costAfter,
    savingsMicros: savings,
    detail: `Route ${easySharePct}% easy ${TASK_TYPE_LABELS[line.taskType].toLowerCase()} requests to ${cheaperTarget.displayName}; ${100 - easySharePct}% stays on ${primaryModel.displayName}.`,
  };
}

function getEffectiveCacheHitRate(model: ModelSpec, cacheHitRateScale: number): number {
  const base =
    model.cache.ttlMinutes !== null && model.cache.ttlMinutes <= 5
      ? BASE_CACHE_HIT_RATE_SHORT_TTL
      : BASE_CACHE_HIT_RATE_LONG_TTL;
  return Math.min(0.95, Math.max(0.1, base * cacheHitRateScale));
}

export function cachingSavings(
  line: WorkloadLineInput,
  cohorts: Cohort[],
  cacheHitRateScale = 1.0
): {
  cohortBreakdowns: CohortCostBreakdown[];
  costAfterCachingMicros: number;
  savingsMicros: number;
  detail: string;
} {
  const prefixTokensPerReq = Math.floor(
    (line.avgInputTokens * line.repeatedPrefixSharePct) / 100
  );
  const uncachedInputTokensPerReq = line.avgInputTokens - prefixTokensPerReq;

  const breakdowns: CohortCostBreakdown[] = [];
  let totalBefore = 0;
  let totalAfter = 0;
  const reasons: string[] = [];

  for (const cohort of cohorts) {
    const model = cohort.model;
    const cohortBaseline = currentCostMicros(
      model,
      cohort.requests,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    totalBefore += cohortBaseline;

    const outputMicros = computeTokenCostMicros(
      cohort.requests * line.avgOutputTokens,
      model.outputPriceUsdPer1M
    );

    if (line.repeatedPrefixSharePct <= 0 || prefixTokensPerReq <= 0) {
      const inputMicros = cohortBaseline - outputMicros;
      breakdowns.push({
        model,
        requests: cohort.requests,
        totalMicros: cohortBaseline,
        cachedPrefixMicros: 0,
        uncachedInputMicros: inputMicros,
        outputMicros,
        cacheApplied: false,
        cacheReason: "No repeated system prompt / prefix share specified.",
      });
      totalAfter += cohortBaseline;
      continue;
    }

    if (!model.cache.supported || model.cache.readPriceUsdPer1M === null) {
      const inputMicros = cohortBaseline - outputMicros;
      const reason = `${model.displayName} does not offer prompt caching.`;
      reasons.push(reason);
      breakdowns.push({
        model,
        requests: cohort.requests,
        totalMicros: cohortBaseline,
        cachedPrefixMicros: 0,
        uncachedInputMicros: inputMicros,
        outputMicros,
        cacheApplied: false,
        cacheReason: reason,
      });
      totalAfter += cohortBaseline;
      continue;
    }

    const minTokens = model.cache.minPrefixTokens ?? 0;
    if (prefixTokensPerReq < minTokens) {
      const inputMicros = cohortBaseline - outputMicros;
      const reason = `Repeated prefix (${prefixTokensPerReq.toLocaleString()} tokens) is below ${model.displayName}'s ${minTokens.toLocaleString()}-token minimum.`;
      reasons.push(reason);
      breakdowns.push({
        model,
        requests: cohort.requests,
        totalMicros: cohortBaseline,
        cachedPrefixMicros: 0,
        uncachedInputMicros: inputMicros,
        outputMicros,
        cacheApplied: false,
        cacheReason: reason,
      });
      totalAfter += cohortBaseline;
      continue;
    }

    const hitRate = getEffectiveCacheHitRate(model, cacheHitRateScale);
    const totalPrefixTokens = cohort.requests * prefixTokensPerReq;
    const hitTokens = Math.round(totalPrefixTokens * hitRate);
    const missTokens = totalPrefixTokens - hitTokens;

    const hitCostMicros = computeTokenCostMicros(
      hitTokens,
      model.cache.readPriceUsdPer1M
    );
    const missWriteCostMicros = computeTokenCostMicros(
      missTokens,
      model.inputPriceUsdPer1M * model.cache.writeMultiplier
    );
    const cachedPrefixMicros = hitCostMicros + missWriteCostMicros;

    const uncachedInputMicros = computeTokenCostMicros(
      cohort.requests * uncachedInputTokensPerReq,
      model.inputPriceUsdPer1M
    );
    const candidateTotal = cachedPrefixMicros + uncachedInputMicros + outputMicros;

    // Clamp: never enable caching if write penalties exceed read savings
    if (candidateTotal >= cohortBaseline) {
      const inputMicros = cohortBaseline - outputMicros;
      const reason = `Cache write surcharge outweighs read savings at ${Math.round(hitRate * 100)}% hit rate.`;
      reasons.push(reason);
      breakdowns.push({
        model,
        requests: cohort.requests,
        totalMicros: cohortBaseline,
        cachedPrefixMicros: 0,
        uncachedInputMicros: inputMicros,
        outputMicros,
        cacheApplied: false,
        cacheReason: reason,
      });
      totalAfter += cohortBaseline;
    } else {
      const pctHit = Math.round(hitRate * 100);
      const reason = `Cached ${prefixTokensPerReq.toLocaleString()}-token prefix on ${model.displayName} (${pctHit}% assumed hit rate).`;
      reasons.push(reason);
      breakdowns.push({
        model,
        requests: cohort.requests,
        totalMicros: candidateTotal,
        cachedPrefixMicros,
        uncachedInputMicros,
        outputMicros,
        cacheApplied: true,
        cacheReason: reason,
      });
      totalAfter += candidateTotal;
    }
  }

  const savings = Math.max(0, totalBefore - totalAfter);
  return {
    cohortBreakdowns: breakdowns,
    costAfterCachingMicros: totalAfter,
    savingsMicros: savings,
    detail:
      reasons[0] ??
      (line.repeatedPrefixSharePct > 0
        ? "Prefix caching evaluated."
        : "No repeated prefix share provided (0%)."),
  };
}

export function batchSavings(
  line: WorkloadLineInput,
  cohortBreakdowns: CohortCostBreakdown[]
): {
  costAfterBatchMicros: number;
  savingsMicros: number;
  detail: string;
} {
  let totalBefore = 0;
  let totalAfter = 0;
  const notes: string[] = [];

  for (const cohort of cohortBreakdowns) {
    totalBefore += cohort.totalMicros;

    if (line.batchableSharePct <= 0) {
      totalAfter += cohort.totalMicros;
      continue;
    }

    const model = cohort.model;
    if (!model.batch.supported || model.batch.discountPct <= 0) {
      notes.push(`${model.displayName} has no batch discount modeled.`);
      totalAfter += cohort.totalMicros;
      continue;
    }

    const batchShare = line.batchableSharePct;
    const discountFactorNum = 100 - model.batch.discountPct;

    if (model.batch.stacksWithCache) {
      // Providers like Anthropic stack 50% batch discount on top of cached tokens
      const batchPortionBefore = scaleMicros(cohort.totalMicros, batchShare, 100);
      const syncPortion = cohort.totalMicros - batchPortionBefore;
      const batchPortionAfter = scaleMicros(
        batchPortionBefore,
        discountFactorNum,
        100
      );
      const cohortAfter = syncPortion + batchPortionAfter;
      totalAfter += Math.min(cohort.totalMicros, cohortAfter);
      notes.push(
        `${model.batch.discountPct}% ${model.batch.mode === "off_peak_window" ? "off-peak" : "batch"} discount on ${batchShare}% async share (stacks with cache on ${model.displayName}).`
      );
    } else {
      // Non-stacking providers: batch discounts uncached input & output,
      // and uses whichever is cheaper for the prefix (already-cached rate vs batch input rate).
      const batchUncachedInputBefore = scaleMicros(
        cohort.uncachedInputMicros,
        batchShare,
        100
      );
      const batchOutputBefore = scaleMicros(cohort.outputMicros, batchShare, 100);
      const batchPrefixBefore = scaleMicros(
        cohort.cachedPrefixMicros,
        batchShare,
        100
      );

      const batchUncachedInputAfter = scaleMicros(
        batchUncachedInputBefore,
        discountFactorNum,
        100
      );
      const batchOutputAfter = scaleMicros(
        batchOutputBefore,
        discountFactorNum,
        100
      );

      // Compare batch-on-uncached-prefix vs keeping cached prefix price
      const prefixTokensPerReq = Math.floor(
        (line.avgInputTokens * line.repeatedPrefixSharePct) / 100
      );
      const fullUncachedPrefixForBatch = scaleMicros(
        computeTokenCostMicros(
          cohort.requests * prefixTokensPerReq,
          model.inputPriceUsdPer1M
        ),
        batchShare,
        100
      );
      const batchRawPrefixAfter = scaleMicros(
        fullUncachedPrefixForBatch,
        discountFactorNum,
        100
      );
      const effectiveBatchPrefixAfter = cohort.cacheApplied
        ? Math.min(batchPrefixBefore, batchRawPrefixAfter)
        : batchRawPrefixAfter;

      const batchPortionBefore =
        batchUncachedInputBefore + batchOutputBefore + batchPrefixBefore;
      const batchPortionAfter =
        batchUncachedInputAfter + batchOutputAfter + effectiveBatchPrefixAfter;
      const syncPortion = cohort.totalMicros - batchPortionBefore;
      const cohortAfter = syncPortion + batchPortionAfter;

      totalAfter += Math.min(cohort.totalMicros, cohortAfter);
      notes.push(
        `${model.batch.discountPct}% ${model.batch.mode === "off_peak_window" ? "off-peak" : "batch"} discount on ${batchShare}% async share (uncached input & output).`
      );
    }
  }

  const savings = Math.max(0, totalBefore - totalAfter);
  return {
    costAfterBatchMicros: totalAfter,
    savingsMicros: savings,
    detail:
      line.batchableSharePct <= 0
        ? "No traffic marked as tolerant of up to 24h latency (0%)."
        : notes[0] ?? "Batch discount evaluated.",
  };
}

export function committedDiscount(
  costBeforeMicros: number,
  enabled: boolean
): {
  costAfterMicros: number;
  savingsMicros: number;
  detail: string;
} {
  if (!enabled || costBeforeMicros <= 0) {
    return {
      costAfterMicros: costBeforeMicros,
      savingsMicros: 0,
      detail: enabled
        ? "No remaining spend to discount."
        : "Meterline committed capacity discount excluded in options.",
    };
  }
  const after = scaleMicros(
    costBeforeMicros,
    100 - METERLINE_COMMITTED_DISCOUNT_PCT,
    100
  );
  const savings = Math.max(0, costBeforeMicros - after);
  return {
    costAfterMicros: after,
    savingsMicros: savings,
    detail: `Assumed flat ${METERLINE_COMMITTED_DISCOUNT_PCT}% Meterline committed-use capacity discount on residual spend.`,
  };
}

function buildTopThreeOptions(
  line: WorkloadLineInput,
  currentModel: ModelSpec,
  recommendedPrimary: ModelSpec,
  candidatesSorted: ModelSpec[]
): ModelOptionSummary[] {
  const currentMonthlyMicros = currentCostMicros(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Ensure recommendedPrimary is represented and up to 3 total distinct options
  const ordered: ModelSpec[] = [];
  if (candidatesSorted.some((m) => m.id === recommendedPrimary.id)) {
    ordered.push(recommendedPrimary);
  }
  for (const cand of candidatesSorted) {
    if (ordered.length >= 3) break;
    if (!ordered.some((o) => o.id === cand.id)) {
      ordered.push(cand);
    }
  }
  if (ordered.length < 3 && !ordered.some((o) => o.id === currentModel.id)) {
    ordered.push(currentModel);
  }

  return ordered.slice(0, 3).map((m) => {
    const monthlyCostMicros = currentCostMicros(
      m,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const monthlyCostUsd = microsToUsd(monthlyCostMicros);
    const currentUsd = microsToUsd(currentMonthlyMicros);
    return {
      modelId: m.id,
      displayName: m.displayName,
      provider: m.provider,
      providerLabel: m.providerLabel,
      capabilityGrade: getCapabilityGrade(m.id, line.taskType),
      monthlyCostMicros,
      monthlyCostUsd,
      deltaFromCurrentUsd: monthlyCostUsd - currentUsd,
      tradeoff: m.tradeoffSummary,
      isCurrent: m.id === currentModel.id,
      isRecommendedPrimary: m.id === recommendedPrimary.id,
    };
  });
}

function buildOneSentenceReason(
  line: WorkloadLineInput,
  currentModel: ModelSpec,
  primaryModel: ModelSpec,
  levers: LeverContribution[],
  totalSavingsMicros: number
): string {
  if (totalSavingsMicros <= 0) {
    return `${currentModel.displayName} is already the most cost-effective verified option for ${TASK_TYPE_LABELS[line.taskType].toLowerCase()} under "${QUALITY_REQUIREMENT_LABELS[line.qualityRequirement]}".`;
  }

  const topLever = [...levers].sort((a, b) => b.savingsMicros - a.savingsMicros)[0];
  if (primaryModel.id !== currentModel.id) {
    return `Switching ${TASK_TYPE_LABELS[line.taskType].toLowerCase()} from ${currentModel.displayName} to ${primaryModel.displayName} plus ${topLever && topLever.key !== "downgrade" ? topLever.label.toLowerCase() : "protocol optimizations"} cuts ${formatUsd(microsToUsd(totalSavingsMicros))}/mo without violating "${QUALITY_REQUIREMENT_LABELS[line.qualityRequirement]}".`;
  }

  return `Keeping ${currentModel.displayName} and capturing ${topLever?.label.toLowerCase() ?? "optimization levers"} saves ${formatUsd(microsToUsd(totalSavingsMicros))}/mo while preserving your current model quality.`;
}

function analyzeLineWithScenario(
  line: WorkloadLineInput,
  options: WorkloadOptions,
  scenario: ScenarioOverrides
): LineAnalysisResult {
  const currentModel = MODEL_BY_ID.get(line.modelId);

  if (!currentModel) {
    return {
      lineId: line.id,
      label: line.label,
      status: "unknown_model",
      statusMessage: `Model "${line.modelId}" is not in catalog ${PRICING_CATALOG_VERSION}; no savings claimed.`,
      currentModelId: line.modelId,
      currentModelName: line.modelId,
      currentProvider: line.provider,
      recommendedPrimaryModelId: line.modelId,
      recommendedPrimaryModelName: line.modelId,
      recommendedPrimaryProvider: line.provider,
      routingEasyModelId: null,
      routingEasyModelName: null,
      routingEasySharePct: 0,
      currentMonthlyCostMicros: 0,
      optimizedMonthlyCostMicros: 0,
      totalSavingsMicros: 0,
      currentMonthlyCostUsd: 0,
      optimizedMonthlyCostUsd: 0,
      monthlySavingsUsd: 0,
      annualSavingsUsd: 0,
      savingsPct: 0,
      levers: [],
      topThreeModels: [],
      oneSentenceReason: `Model "${line.modelId}" is unknown in the verified catalog, so no cost estimate was produced.`,
      assumptionsUsed: [],
    };
  }

  if (currentModel.status === "retired") {
    const replacement = currentModel.replacedBy
      ? MODEL_BY_ID.get(currentModel.replacedBy)
      : undefined;
    return {
      lineId: line.id,
      label: line.label,
      status: "retired_model",
      statusMessage: `Model "${currentModel.displayName}" is retired.${replacement ? ` Migrate to ${replacement.displayName} (${replacement.id}) to run a verified estimate.` : ""}`,
      currentModelId: currentModel.id,
      currentModelName: currentModel.displayName,
      currentProvider: currentModel.provider,
      recommendedPrimaryModelId: replacement?.id ?? currentModel.id,
      recommendedPrimaryModelName: replacement?.displayName ?? currentModel.displayName,
      recommendedPrimaryProvider: replacement?.provider ?? currentModel.provider,
      routingEasyModelId: null,
      routingEasyModelName: null,
      routingEasySharePct: 0,
      currentMonthlyCostMicros: 0,
      optimizedMonthlyCostMicros: 0,
      totalSavingsMicros: 0,
      currentMonthlyCostUsd: 0,
      optimizedMonthlyCostUsd: 0,
      monthlySavingsUsd: 0,
      annualSavingsUsd: 0,
      savingsPct: 0,
      levers: [],
      topThreeModels: [],
      oneSentenceReason: `${currentModel.displayName} is retired${replacement ? `; select ${replacement.displayName} for a verified cost breakdown` : ""}.`,
      assumptionsUsed: [],
    };
  }

  if (!currentModel.verifiedPrice) {
    return {
      lineId: line.id,
      label: line.label,
      status: "unverified_model",
      statusMessage: `Pricing for "${currentModel.displayName}" is unverified; refusing to claim numeric savings.`,
      currentModelId: currentModel.id,
      currentModelName: currentModel.displayName,
      currentProvider: currentModel.provider,
      recommendedPrimaryModelId: currentModel.id,
      recommendedPrimaryModelName: currentModel.displayName,
      recommendedPrimaryProvider: currentModel.provider,
      routingEasyModelId: null,
      routingEasyModelName: null,
      routingEasySharePct: 0,
      currentMonthlyCostMicros: 0,
      optimizedMonthlyCostMicros: 0,
      totalSavingsMicros: 0,
      currentMonthlyCostUsd: 0,
      optimizedMonthlyCostUsd: 0,
      monthlySavingsUsd: 0,
      annualSavingsUsd: 0,
      savingsPct: 0,
      levers: [],
      topThreeModels: [],
      oneSentenceReason: `Pricing for ${currentModel.displayName} is pending official verification.`,
      assumptionsUsed: [],
    };
  }

  // Step 0: Baseline cost
  const c0 = currentCostMicros(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Step 1: Model Downgrade
  const { primaryModel, candidatesSorted } = downgradeOptions(
    line,
    currentModel,
    options.allowCrossProvider
  );
  const c1 = currentCostMicros(
    primaryModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const downgradeSavingsMicros = Math.max(0, c0 - c1);

  // Step 2: Smart Routing (operates strictly on post-downgrade model c1)
  const routing = routingSavings(
    line,
    primaryModel,
    candidatesSorted,
    scenario.routingShareScale
  );
  const c2 = c1 - routing.savingsMicros;

  // Step 3: Prompt Caching (operates on actual post-downgrade + post-routing cohorts)
  const caching = cachingSavings(line, routing.cohorts, scenario.cacheHitRateScale);
  const c3 = c2 - caching.savingsMicros;

  // Step 4: Batch / Off-Peak Pricing (operates on residual post-caching cohorts)
  const batch = batchSavings(line, caching.cohortBreakdowns);
  const c4 = c3 - batch.savingsMicros;

  // Step 5: Meterline Committed Capacity (-20% flat off residual list spend c4)
  const committed = committedDiscount(c4, scenario.includeCommitted);
  const c5 = c4 - committed.savingsMicros;

  const totalSavingsMicros = c0 - c5;

  const levers: LeverContribution[] = [
    {
      key: "downgrade",
      label: LEVER_LABELS.downgrade,
      savingsMicros: downgradeSavingsMicros,
      savingsUsd: microsToUsd(downgradeSavingsMicros),
      detail:
        primaryModel.id === currentModel.id
          ? `Kept ${currentModel.displayName} as primary model.`
          : `Switch primary workload from ${currentModel.displayName} to ${primaryModel.displayName}.`,
    },
    {
      key: "routing",
      label: LEVER_LABELS.routing,
      savingsMicros: routing.savingsMicros,
      savingsUsd: microsToUsd(routing.savingsMicros),
      detail: routing.detail,
    },
    {
      key: "caching",
      label: LEVER_LABELS.caching,
      savingsMicros: caching.savingsMicros,
      savingsUsd: microsToUsd(caching.savingsMicros),
      detail: caching.detail,
    },
    {
      key: "batch",
      label: LEVER_LABELS.batch,
      savingsMicros: batch.savingsMicros,
      savingsUsd: microsToUsd(batch.savingsMicros),
      detail: batch.detail,
    },
    {
      key: "committed",
      label: LEVER_LABELS.committed,
      savingsMicros: committed.savingsMicros,
      savingsUsd: microsToUsd(committed.savingsMicros),
      detail: committed.detail,
    },
  ];

  const topThreeModels = buildTopThreeOptions(
    line,
    currentModel,
    primaryModel,
    candidatesSorted
  );

  const currentMonthlyCostUsd = microsToUsd(c0);
  const optimizedMonthlyCostUsd = microsToUsd(c5);
  const monthlySavingsUsd = microsToUsd(totalSavingsMicros);
  const annualSavingsUsd = microsToUsd(totalSavingsMicros * 12);
  const savingsPct = c0 > 0 ? Math.round((totalSavingsMicros / c0) * 1000) / 10 : 0;

  return {
    lineId: line.id,
    label: line.label,
    status: "analyzed",
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    currentProvider: currentModel.provider,
    recommendedPrimaryModelId: primaryModel.id,
    recommendedPrimaryModelName: primaryModel.displayName,
    recommendedPrimaryProvider: primaryModel.provider,
    routingEasyModelId: routing.easyModel?.id ?? null,
    routingEasyModelName: routing.easyModel?.displayName ?? null,
    routingEasySharePct: routing.easySharePct,
    currentMonthlyCostMicros: c0,
    optimizedMonthlyCostMicros: c5,
    totalSavingsMicros,
    currentMonthlyCostUsd,
    optimizedMonthlyCostUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    savingsPct,
    levers,
    topThreeModels,
    oneSentenceReason: buildOneSentenceReason(
      line,
      currentModel,
      primaryModel,
      levers,
      totalSavingsMicros
    ),
    assumptionsUsed: [
      routing.detail,
      caching.detail,
      batch.detail,
      committed.detail,
    ],
  };
}

export function analyzeLine(
  line: WorkloadLineInput,
  options: Partial<WorkloadOptions> = {}
): LineAnalysisResult {
  const resolved: WorkloadOptions = {
    allowCrossProvider: options.allowCrossProvider ?? true,
    includeCommittedDiscount: options.includeCommittedDiscount ?? true,
  };
  return analyzeLineWithScenario(line, resolved, {
    cacheHitRateScale: 1.0,
    routingShareScale: 1.0,
    includeCommitted: resolved.includeCommittedDiscount,
  });
}

export function analyzeWorkload(input: WorkloadInput): WorkloadReport {
  const options: WorkloadOptions = {
    allowCrossProvider: input.options?.allowCrossProvider ?? true,
    includeCommittedDiscount: input.options?.includeCommittedDiscount ?? true,
  };

  const baseLines = input.lines.map((line) =>
    analyzeLineWithScenario(line, options, {
      cacheHitRateScale: 1.0,
      routingShareScale: 1.0,
      includeCommitted: options.includeCommittedDiscount,
    })
  );

  // Conservative and optimistic scenario bands
  const conservativeTotalMicros = input.lines.reduce(
    (sum, line) =>
      sum +
      analyzeLineWithScenario(line, options, {
        cacheHitRateScale: 0.75, // 60% hit rate on 80% base
        routingShareScale: 0.7,
        includeCommitted: false, // conservative excludes committed discount
      }).totalSavingsMicros,
    0
  );

  const optimisticTotalMicros = input.lines.reduce(
    (sum, line) =>
      sum +
      analyzeLineWithScenario(line, options, {
        cacheHitRateScale: 1.15, // 92% hit rate on 80% base
        routingShareScale: 1.2,
        includeCommitted: options.includeCommittedDiscount,
      }).totalSavingsMicros,
    0
  );

  const currentMonthlyCostMicros = baseLines.reduce(
    (sum, l) => sum + l.currentMonthlyCostMicros,
    0
  );
  const optimizedMonthlyCostMicros = baseLines.reduce(
    (sum, l) => sum + l.optimizedMonthlyCostMicros,
    0
  );
  const totalMonthlySavingsMicros =
    currentMonthlyCostMicros - optimizedMonthlyCostMicros;

  const leverKeys: LeverKey[] = [
    "downgrade",
    "routing",
    "caching",
    "batch",
    "committed",
  ];
  const leverTotals: LeverContribution[] = leverKeys.map((key) => {
    const sumMicros = baseLines.reduce((acc, line) => {
      const found = line.levers.find((lv) => lv.key === key);
      return acc + (found?.savingsMicros ?? 0);
    }, 0);
    return {
      key,
      label: LEVER_LABELS[key],
      savingsMicros: sumMicros,
      savingsUsd: microsToUsd(sumMicros),
      detail: `${LEVER_LABELS[key]} contribution across all workload lines.`,
    };
  });

  const currentMonthlyCostUsd = microsToUsd(currentMonthlyCostMicros);
  const optimizedMonthlyCostUsd = microsToUsd(optimizedMonthlyCostMicros);
  const monthlySavingsUsd = microsToUsd(totalMonthlySavingsMicros);
  const annualSavingsUsd = microsToUsd(totalMonthlySavingsMicros * 12);
  const savingsPct =
    currentMonthlyCostMicros > 0
      ? Math.round((totalMonthlySavingsMicros / currentMonthlyCostMicros) * 1000) /
        10
      : 0;

  const ctaTier =
    monthlySavingsUsd > 1000
      ? "high_savings"
      : monthlySavingsUsd < 50
        ? "low_savings"
        : "standard";

  const assumptions: EngineAssumptions = {
    catalogVersion: PRICING_CATALOG_VERSION,
    committedDiscountPct: METERLINE_COMMITTED_DISCOUNT_PCT,
    baseCacheHitRateLongTtlPct: Math.round(BASE_CACHE_HIT_RATE_LONG_TTL * 100),
    baseCacheHitRateShortTtlPct: Math.round(BASE_CACHE_HIT_RATE_SHORT_TTL * 100),
    leverOrder: leverKeys,
    allowCrossProvider: options.allowCrossProvider,
    includeCommittedDiscount: options.includeCommittedDiscount,
  };

  return {
    catalogVersion: PRICING_CATALOG_VERSION,
    analyzedAtIso: new Date().toISOString(),
    ctaTier,
    currentMonthlyCostMicros,
    optimizedMonthlyCostMicros,
    totalMonthlySavingsMicros,
    currentMonthlyCostUsd,
    optimizedMonthlyCostUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    savingsPct,
    leverTotals,
    scenarios: {
      conservativeSavingsUsd: microsToUsd(conservativeTotalMicros),
      baseSavingsUsd: monthlySavingsUsd,
      optimisticSavingsUsd: microsToUsd(optimisticTotalMicros),
    },
    lines: baseLines,
    assumptions,
  };
}
