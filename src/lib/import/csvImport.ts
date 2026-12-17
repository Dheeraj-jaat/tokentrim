import { z } from "zod";
import { MODEL_BY_ID, type ProviderId } from "@/data/models";
import type { WorkloadLineInput } from "@/lib/engine";

export const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB strict limit

export interface CsvColumnMapping {
  modelColumn: string;
  inputTokensColumn: string;
  outputTokensColumn: string;
  requestsColumn?: string;
}

export const OPENAI_DEFAULT_MAPPING: CsvColumnMapping = {
  modelColumn: "model",
  inputTokensColumn: "n_context_tokens_total",
  outputTokensColumn: "n_generated_tokens_total",
  requestsColumn: "n_requests",
};

export const ANTHROPIC_DEFAULT_MAPPING: CsvColumnMapping = {
  modelColumn: "model",
  inputTokensColumn: "input_tokens",
  outputTokensColumn: "output_tokens",
  requestsColumn: "requests",
};

export interface CsvImportSummary {
  lines: WorkloadLineInput[];
  unmatchedModels: string[];
  rowsParsed: number;
}

const rawNumberSchema = z.preprocess((v) => {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const cleaned = v.replace(/,/g, "").trim();
    if (cleaned === "") return 0;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}, z.number().min(0).max(1_000_000_000_000));

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function extractCsvHeaders(csvText: string): string[] {
  const firstLine = csvText.split(/\r?\n/).find((l) => l.trim().length > 0);
  if (!firstLine) return [];
  return splitCsvLine(firstLine).map((h) => h.trim());
}

function normalizeModelAlias(rawModel: string): string {
  const lower = rawModel.trim().toLowerCase();
  if (MODEL_BY_ID.has(lower)) return lower;
  // Map common dated snapshots/aliases cleanly when unambiguous
  if (lower.startsWith("gpt-6.3-astra")) return "gpt-6.3-astra";
  if (lower.startsWith("gpt-6.2-sol")) return "gpt-6.2-sol";
  if (lower.startsWith("gpt-6.1-terra")) return "gpt-6.1-terra";
  if (lower.startsWith("gpt-6-luna")) return "gpt-6-luna";
  if (lower.startsWith("claude-opus-5-5")) return "claude-opus-5-5";
  if (lower.startsWith("claude-sonnet-5-5")) return "claude-sonnet-5-5";
  if (lower.startsWith("claude-haiku-5-5")) return "claude-haiku-5-5";
  if (lower.startsWith("gemini-4-carbon")) return "gemini-4-carbon";
  if (lower.startsWith("gemini-4-hydrogen")) return "gemini-4-hydrogen";
  if (lower.startsWith("gemini-3.1-flash-lite")) return "gemini-3.1-flash-lite";
  return rawModel.trim();
}

export function parseUsageCsv(
  csvText: string,
  mapping: CsvColumnMapping
): CsvImportSummary {
  if (csvText.length > MAX_CSV_BYTES) {
    throw new Error("CSV exceeds 2 MB size limit.");
  }

  const linesRaw = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (linesRaw.length < 2) {
    throw new Error("CSV must include a header row and at least one data row.");
  }

  const headers = splitCsvLine(linesRaw[0]).map((h) => h.toLowerCase());
  const idxModel = headers.indexOf(mapping.modelColumn.toLowerCase());
  const idxIn = headers.indexOf(mapping.inputTokensColumn.toLowerCase());
  const idxOut = headers.indexOf(mapping.outputTokensColumn.toLowerCase());
  const idxReq = mapping.requestsColumn
    ? headers.indexOf(mapping.requestsColumn.toLowerCase())
    : -1;

  if (idxModel === -1 || idxIn === -1 || idxOut === -1) {
    throw new Error(
      "Selected column names were not found in the CSV header row. Adjust column mapping below."
    );
  }

  const grouped = new Map<
    string,
    {
      provider: ProviderId;
      displayName: string;
      requests: number;
      inputTokens: number;
      outputTokens: number;
    }
  >();
  const unmatched = new Set<string>();
  let rowsParsed = 0;

  for (let i = 1; i < linesRaw.length; i += 1) {
    const cols = splitCsvLine(linesRaw[i]);
    const rawModel = cols[idxModel] ?? "";
    if (!rawModel) continue;

    const inParsed = rawNumberSchema.safeParse(cols[idxIn] ?? "0");
    const outParsed = rawNumberSchema.safeParse(cols[idxOut] ?? "0");
    const reqParsed =
      idxReq >= 0
        ? rawNumberSchema.safeParse(cols[idxReq] ?? "1")
        : { success: true as const, data: 1 };

    if (!inParsed.success || !outParsed.success || !reqParsed.success) {
      continue;
    }

    rowsParsed += 1;
    const normalizedId = normalizeModelAlias(rawModel);
    const modelSpec = MODEL_BY_ID.get(normalizedId);

    if (!modelSpec || modelSpec.status !== "active") {
      unmatched.add(rawModel);
      continue;
    }

    const existing = grouped.get(modelSpec.id) ?? {
      provider: modelSpec.provider,
      displayName: modelSpec.displayName,
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
    };

    existing.requests += Math.max(1, Math.round(reqParsed.data));
    existing.inputTokens += Math.round(inParsed.data);
    existing.outputTokens += Math.round(outParsed.data);
    grouped.set(modelSpec.id, existing);
  }

  const resultLines: WorkloadLineInput[] = [];
  let idx = 1;
  for (const [modelId, agg] of grouped.entries()) {
    const avgIn = Math.max(1, Math.round(agg.inputTokens / agg.requests));
    const avgOut = Math.max(1, Math.round(agg.outputTokens / agg.requests));
    resultLines.push({
      id: `csv-${idx}`,
      label: `Imported: ${agg.displayName}`,
      provider: agg.provider,
      modelId,
      requestsPerMonth: agg.requests,
      avgInputTokens: avgIn,
      avgOutputTokens: avgOut,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixSharePct: 0,
      batchableSharePct: 0,
    });
    idx += 1;
  }

  return {
    lines: resultLines,
    unmatchedModels: Array.from(unmatched),
    rowsParsed,
  };
}
