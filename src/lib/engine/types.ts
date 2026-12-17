import type { ProviderId } from "@/data/models";
import type { CapabilityGrade, QualityRequirement, TaskType } from "@/data/tiers";

export interface WorkloadLineInput {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 100 */
  repeatedPrefixSharePct: number;
  /** 0 to 100 */
  batchableSharePct: number;
}

export interface WorkloadOptions {
  allowCrossProvider: boolean;
  includeCommittedDiscount: boolean;
}

export interface WorkloadInput {
  lines: WorkloadLineInput[];
  options?: Partial<WorkloadOptions>;
}

export type LeverKey =
  | "downgrade"
  | "routing"
  | "caching"
  | "batch"
  | "committed";

export interface LeverContribution {
  key: LeverKey;
  label: string;
  savingsMicros: number;
  savingsUsd: number;
  detail: string;
}

export interface ModelOptionSummary {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  providerLabel: string;
  capabilityGrade: CapabilityGrade;
  monthlyCostMicros: number;
  monthlyCostUsd: number;
  deltaFromCurrentUsd: number;
  tradeoff: string;
  isCurrent: boolean;
  isRecommendedPrimary: boolean;
}

export interface ScenarioBand {
  conservativeSavingsUsd: number;
  baseSavingsUsd: number;
  optimisticSavingsUsd: number;
}

export interface LineAnalysisResult {
  lineId: string;
  label: string;
  status: "analyzed" | "retired_model" | "unverified_model" | "unknown_model";
  statusMessage?: string;
  currentModelId: string;
  currentModelName: string;
  currentProvider: ProviderId;
  recommendedPrimaryModelId: string;
  recommendedPrimaryModelName: string;
  recommendedPrimaryProvider: ProviderId;
  routingEasyModelId: string | null;
  routingEasyModelName: string | null;
  routingEasySharePct: number;
  currentMonthlyCostMicros: number;
  optimizedMonthlyCostMicros: number;
  totalSavingsMicros: number;
  currentMonthlyCostUsd: number;
  optimizedMonthlyCostUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  levers: LeverContribution[];
  topThreeModels: ModelOptionSummary[];
  oneSentenceReason: string;
  assumptionsUsed: string[];
}

export type ReportCtaTier = "high_savings" | "standard" | "low_savings";

export interface EngineAssumptions {
  catalogVersion: string;
  committedDiscountPct: number;
  baseCacheHitRateLongTtlPct: number;
  baseCacheHitRateShortTtlPct: number;
  leverOrder: LeverKey[];
  allowCrossProvider: boolean;
  includeCommittedDiscount: boolean;
}

export interface WorkloadReport {
  catalogVersion: string;
  analyzedAtIso: string;
  ctaTier: ReportCtaTier;
  currentMonthlyCostMicros: number;
  optimizedMonthlyCostMicros: number;
  totalMonthlySavingsMicros: number;
  currentMonthlyCostUsd: number;
  optimizedMonthlyCostUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  leverTotals: LeverContribution[];
  scenarios: ScenarioBand;
  lines: LineAnalysisResult[];
  assumptions: EngineAssumptions;
}
