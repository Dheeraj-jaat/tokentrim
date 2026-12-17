import type { EngineAssumptions, WorkloadInput, WorkloadReport } from "@/lib/engine";
import type { CreateLeadInput } from "@/lib/validation/leads";

export interface StoredReportRecord {
  id: string;
  workload: WorkloadInput;
  report: WorkloadReport;
  assumptions: EngineAssumptions;
  pricesVersion: string;
  monthlySavingsUsd: number;
  createdAtIso: string;
}

/**
 * Strictly allowlisted public projection of a report.
 * Never includes email, company, role, IP, or lead identifiers.
 */
export interface PublicReportPayload {
  id: string;
  pricesVersion: string;
  createdAtIso: string;
  workload: WorkloadInput;
  report: WorkloadReport;
}

export interface StoredLeadRecord {
  id: string;
  reportId: string;
  email: string;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  leadType: CreateLeadInput["leadType"];
  consent: boolean;
  unsubscribed: boolean;
  lastAlertedVersion: string | null;
  createdAtIso: string;
}

export function toPublicReport(record: StoredReportRecord): PublicReportPayload {
  return {
    id: record.id,
    pricesVersion: record.pricesVersion,
    createdAtIso: record.createdAtIso,
    workload: record.workload,
    report: record.report,
  };
}
