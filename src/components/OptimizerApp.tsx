"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import {
  analyzeWorkload,
  type WorkloadInput,
  type WorkloadReport,
} from "@/lib/engine";
import type { ExtractedWorkloadLine } from "@/lib/intake/schema";
import { workloadInputSchema } from "@/lib/validation/workload";
import { CsvImportModal } from "./CsvImportModal";
import { PlainEnglishIntake } from "./PlainEnglishIntake";
import { WORKLOAD_PRESETS } from "./presets";
import { ResultsView } from "./ResultsView";
import {
  WorkloadForm,
  type DraftWorkloadLine,
  type FieldErrorMap,
} from "./WorkloadForm";

export const WORKLOAD_STORAGE_KEY = "tokentrim:workload:v1";
const STORAGE_EVENT = "tokentrim:draft-updated";

const storedDraftSchema = z.object({
  version: z.literal(1),
  allowCrossProvider: z.boolean(),
  includeCommittedDiscount: z.boolean(),
  lines: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        provider: z.enum([
          "openai",
          "anthropic",
          "google",
          "mistral",
          "deepseek",
          "groq",
          "together",
        ]),
        modelId: z.string(),
        requestsPerMonth: z.number().nullable(),
        avgInputTokens: z.number().nullable(),
        avgOutputTokens: z.number().nullable(),
        taskType: z.enum([
          "chat",
          "classification",
          "summarisation",
          "code",
          "rag",
          "agentic",
        ]),
        qualityRequirement: z.enum([
          "must_stay_frontier",
          "good_enough",
          "cheapest_works",
        ]),
        repeatedPrefixSharePct: z.number().nullable(),
        batchableSharePct: z.number().nullable(),
        inferredFields: z.array(z.string()).optional(),
        assumptions: z.array(z.string()).optional(),
        needsUserConfirmation: z.boolean().optional(),
      })
    )
    .min(1),
});

interface DraftState {
  lines: DraftWorkloadLine[];
  allowCrossProvider: boolean;
  includeCommittedDiscount: boolean;
  storageNotice: string | null;
}

function getDefaultLines(): DraftWorkloadLine[] {
  return WORKLOAD_PRESETS[0].lines.map((l) => ({ ...l }));
}

const DEFAULT_DRAFT: DraftState = {
  lines: getDefaultLines(),
  allowCrossProvider: true,
  includeCommittedDiscount: true,
  storageNotice: null,
};

let cachedRaw: string | null | undefined;
let cachedParsed: DraftState = DEFAULT_DRAFT;

function parseDraftSnapshot(raw: string | null): DraftState {
  if (raw === cachedRaw) return cachedParsed;
  cachedRaw = raw;

  if (!raw) {
    cachedParsed = DEFAULT_DRAFT;
    return cachedParsed;
  }

  try {
    const parsedJson = JSON.parse(raw) as unknown;
    const checked = storedDraftSchema.safeParse(parsedJson);
    if (checked.success) {
      cachedParsed = {
        lines: checked.data.lines,
        allowCrossProvider: checked.data.allowCrossProvider,
        includeCommittedDiscount: checked.data.includeCommittedDiscount,
        storageNotice: null,
      };
      return cachedParsed;
    }
    cachedParsed = {
      ...DEFAULT_DRAFT,
      storageNotice:
        "Saved browser draft was outdated or invalid and has been reset to defaults.",
    };
    return cachedParsed;
  } catch {
    cachedParsed = {
      ...DEFAULT_DRAFT,
      storageNotice:
        "Saved browser draft could not be parsed and has been reset to defaults.",
    };
    return cachedParsed;
  }
}

function subscribeDraft(callback: () => void): () => void {
  const onUpdate = () => callback();
  window.addEventListener("storage", onUpdate);
  window.addEventListener(STORAGE_EVENT, onUpdate);
  return () => {
    window.removeEventListener("storage", onUpdate);
    window.removeEventListener(STORAGE_EVENT, onUpdate);
  };
}

function getClientDraftSnapshot(): DraftState {
  try {
    const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    return parseDraftSnapshot(raw);
  } catch {
    return DEFAULT_DRAFT;
  }
}

function getServerDraftSnapshot(): DraftState {
  return DEFAULT_DRAFT;
}

function persistDraft(next: Omit<DraftState, "storageNotice">): void {
  try {
    window.localStorage.setItem(
      WORKLOAD_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        allowCrossProvider: next.allowCrossProvider,
        includeCommittedDiscount: next.includeCommittedDiscount,
        lines: next.lines,
      })
    );
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // ignore private-mode / quota errors
  }
}

export function OptimizerApp() {
  const draft = useSyncExternalStore(
    subscribeDraft,
    getClientDraftSnapshot,
    getServerDraftSnapshot
  );

  const [errors, setErrors] = useState<FieldErrorMap>({});
  const [report, setReport] = useState<WorkloadReport | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);

  const builderRef = useRef<HTMLDivElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const { lines, allowCrossProvider, includeCommittedDiscount, storageNotice } =
    draft;

  const updateDraft = useCallback(
    (patch: Partial<Omit<DraftState, "storageNotice">>) => {
      persistDraft({
        lines: patch.lines ?? lines,
        allowCrossProvider: patch.allowCrossProvider ?? allowCrossProvider,
        includeCommittedDiscount:
          patch.includeCommittedDiscount ?? includeCommittedDiscount,
      });
    },
    [lines, allowCrossProvider, includeCommittedDiscount]
  );

  function handleChangeLines(next: DraftWorkloadLine[]) {
    updateDraft({ lines: next });
    setErrors({});
    setReportId(null);
  }

  function handleApplyExtractedLines(extracted: ExtractedWorkloadLine[]) {
    const mapped: DraftWorkloadLine[] = extracted.map((item, idx) => ({
      id: `intake-${Date.now()}-${idx}`,
      label: item.label,
      provider: item.provider,
      modelId: item.modelId,
      requestsPerMonth: item.requestsPerMonth,
      avgInputTokens: item.avgInputTokens,
      avgOutputTokens: item.avgOutputTokens,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      repeatedPrefixSharePct: item.repeatedPrefixSharePct ?? 0,
      batchableSharePct: item.batchableSharePct ?? 0,
      inferredFields: item.inferredFields,
      assumptions: item.assumptions,
      needsUserConfirmation: item.needsUserConfirmation,
    }));
    updateDraft({ lines: mapped });
    setReport(null);
    setReportId(null);
    setErrors({});
    if (typeof builderRef.current?.scrollIntoView === "function") {
      builderRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleFallbackToManual() {
    if (typeof builderRef.current?.scrollIntoView === "function") {
      builderRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleReset() {
    try {
      window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
      cachedRaw = undefined;
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // ignore
    }
    setErrors({});
    setReport(null);
    setReportId(null);
  }

  function buildValidatedWorkload(): WorkloadInput | null {
    const candidate = {
      lines: lines.map((l) => ({
        id: l.id,
        label: l.label,
        provider: l.provider,
        modelId: l.modelId,
        requestsPerMonth: l.requestsPerMonth ?? NaN,
        avgInputTokens: l.avgInputTokens ?? NaN,
        avgOutputTokens: l.avgOutputTokens ?? NaN,
        taskType: l.taskType,
        qualityRequirement: l.qualityRequirement,
        repeatedPrefixSharePct: l.repeatedPrefixSharePct ?? 0,
        batchableSharePct: l.batchableSharePct ?? 0,
      })),
      options: {
        allowCrossProvider,
        includeCommittedDiscount,
      },
    };

    const parsed = workloadInputSchema.safeParse(candidate);
    if (!parsed.success) {
      const map: FieldErrorMap = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!map[key]) {
          map[key] = issue.message;
        }
      }
      setErrors(map);
      return null;
    }

    setErrors({});
    return parsed.data;
  }

  function handleCalculate() {
    const validated = buildValidatedWorkload();
    if (!validated) return;
    const computed = analyzeWorkload(validated);
    setReport(computed);
    setReportId(null);
    setTimeout(() => {
      if (typeof resultsRef.current?.scrollIntoView === "function") {
        resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 50);
  }

  async function ensureReportSaved(): Promise<string | null> {
    if (reportId) return reportId;
    const validated = buildValidatedWorkload();
    if (!validated) return null;

    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validated),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok: boolean; id?: string };
    if (json.ok && json.id) {
      setReportId(json.id);
      return json.id;
    }
    return null;
  }

  return (
    <div className="space-y-8">
      <PlainEnglishIntake
        onApplyExtractedLines={handleApplyExtractedLines}
        onFallbackToManual={handleFallbackToManual}
      />

      <div ref={builderRef}>
        <WorkloadForm
          lines={lines}
          allowCrossProvider={allowCrossProvider}
          includeCommittedDiscount={includeCommittedDiscount}
          errors={errors}
          storageNotice={storageNotice}
          onChangeLines={handleChangeLines}
          onToggleCrossProvider={(val) => {
            updateDraft({ allowCrossProvider: val });
            setReportId(null);
          }}
          onToggleCommitted={(val) => {
            updateDraft({ includeCommittedDiscount: val });
            setReportId(null);
          }}
          onReset={handleReset}
          onOpenCsvModal={() => setCsvOpen(true)}
          onSubmit={handleCalculate}
        />
      </div>

      {report ? (
        <div ref={resultsRef}>
          <ResultsView
            report={report}
            reportId={reportId}
            onEnsureSaved={ensureReportSaved}
          />
        </div>
      ) : null}

      <CsvImportModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        onImportLines={(imported) => {
          updateDraft({
            lines: imported.map((l) => ({ ...l, needsUserConfirmation: true })),
          });
          setReport(null);
          setReportId(null);
          setErrors({});
        }}
      />
    </div>
  );
}
