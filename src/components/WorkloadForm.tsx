"use client";

import { Plus, Trash2, RotateCcw, Upload, AlertCircle } from "lucide-react";
import {
  getModelsByProvider,
  MODEL_BY_ID,
  PROVIDER_META,
  type ProviderId,
} from "@/data/models";
import {
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  type QualityRequirement,
  type TaskType,
} from "@/data/tiers";
import type { WorkloadLineInput } from "@/lib/engine";
import { WORKLOAD_PRESETS } from "./presets";

export interface DraftWorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number | null;
  avgInputTokens: number | null;
  avgOutputTokens: number | null;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixSharePct: number | null;
  batchableSharePct: number | null;
  inferredFields?: string[];
  assumptions?: string[];
  needsUserConfirmation?: boolean;
}

export type FieldErrorMap = Record<string, string>;

interface WorkloadFormProps {
  lines: DraftWorkloadLine[];
  allowCrossProvider: boolean;
  includeCommittedDiscount: boolean;
  errors: FieldErrorMap;
  storageNotice: string | null;
  onChangeLines: (next: DraftWorkloadLine[]) => void;
  onToggleCrossProvider: (val: boolean) => void;
  onToggleCommitted: (val: boolean) => void;
  onReset: () => void;
  onOpenCsvModal: () => void;
  onSubmit: () => void;
}

const MODELS_GROUPED = getModelsByProvider();
const PROVIDER_ORDER: ProviderId[] = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
  "together",
];

function createBlankLine(index: number): DraftWorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    label: `Workload Line ${index}`,
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 50_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixSharePct: 30,
    batchableSharePct: 0,
  };
}

export function WorkloadForm({
  lines,
  allowCrossProvider,
  includeCommittedDiscount,
  errors,
  storageNotice,
  onChangeLines,
  onToggleCrossProvider,
  onToggleCommitted,
  onReset,
  onOpenCsvModal,
  onSubmit,
}: WorkloadFormProps) {
  function updateLine(index: number, patch: Partial<DraftWorkloadLine>) {
    const updated = lines.map((line, idx) => {
      if (idx !== index) return line;
      const changedKeys = Object.keys(patch);
      const nextInferred = line.inferredFields?.filter(
        (f) => !changedKeys.includes(f)
      );
      return {
        ...line,
        ...patch,
        inferredFields: nextInferred,
        needsUserConfirmation:
          patch.modelId !== undefined ? false : line.needsUserConfirmation,
      };
    });
    onChangeLines(updated);
  }

  function handleModelSelect(index: number, newModelId: string) {
    const spec = MODEL_BY_ID.get(newModelId);
    if (!spec) return;
    updateLine(index, {
      modelId: spec.id,
      provider: spec.provider,
    });
  }

  function handleNumberInput(
    index: number,
    field:
      | "requestsPerMonth"
      | "avgInputTokens"
      | "avgOutputTokens"
      | "repeatedPrefixSharePct"
      | "batchableSharePct",
    raw: string
  ) {
    if (raw.trim() === "") {
      updateLine(index, { [field]: null });
      return;
    }
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    updateLine(index, { [field]: parsed });
  }

  function applyPreset(presetId: string) {
    const found = WORKLOAD_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const cloned: DraftWorkloadLine[] = found.lines.map((l: WorkloadLineInput) => ({
      ...l,
    }));
    onChangeLines(cloned);
  }

  const hasUnknownRequired = lines.some(
    (l) =>
      l.requestsPerMonth === null ||
      l.avgInputTokens === null ||
      l.avgOutputTokens === null
  );

  return (
    <section
      aria-labelledby="workload-builder-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="workload-builder-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Workload Builder
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Add one line per LLM endpoint or batch job. Saved locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCsvModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {storageNotice ? (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {storageNotice}
        </div>
      ) : null}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Presets:
        </span>
        {WORKLOAD_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            title={preset.summary}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-400 hover:bg-emerald-50/60 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-emerald-700"
          >
            {preset.name}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        noValidate
        className="space-y-5"
      >
        {lines.map((line, idx) => {
          const linePrefix = `line-${idx}`;
          const isInferred = (field: string) =>
            Boolean(line.inferredFields?.includes(field));
          const errFor = (field: string) => errors[`lines.${idx}.${field}`];

          return (
            <fieldset
              key={line.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <legend className="px-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Workload Line #{idx + 1}
              </legend>

              {line.assumptions && line.assumptions.length > 0 ? (
                <div className="mb-3 rounded-lg border border-sky-200 bg-sky-50/80 px-3 py-2 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
                  <span className="font-semibold">AI Intake Notes: </span>
                  {line.assumptions.join(" • ")}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {/* Label */}
                <div>
                  <label
                    htmlFor={`${linePrefix}-label`}
                    className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Workload name
                  </label>
                  <input
                    id={`${linePrefix}-label`}
                    type="text"
                    value={line.label}
                    onChange={(e) => updateLine(idx, { label: e.target.value })}
                    aria-invalid={Boolean(errFor("label"))}
                    aria-describedby={
                      errFor("label") ? `${linePrefix}-label-err` : undefined
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  {errFor("label") ? (
                    <p
                      id={`${linePrefix}-label-err`}
                      className="mt-1 text-xs text-red-600 dark:text-red-400"
                    >
                      {errFor("label")}
                    </p>
                  ) : null}
                </div>

                {/* Model (grouped by provider) */}
                <div className="sm:col-span-2 lg:col-span-2">
                  <label
                    htmlFor={`${linePrefix}-model`}
                    className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    <span>Current provider &amp; model</span>
                    {(isInferred("modelId") || line.needsUserConfirmation) && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                        Inferred — confirm
                      </span>
                    )}
                  </label>
                  <select
                    id={`${linePrefix}-model`}
                    value={line.modelId}
                    onChange={(e) => handleModelSelect(idx, e.target.value)}
                    aria-invalid={Boolean(errFor("modelId"))}
                    aria-describedby={
                      errFor("modelId") ? `${linePrefix}-model-err` : undefined
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {PROVIDER_ORDER.map((providerId) => (
                      <optgroup
                        key={providerId}
                        label={`${PROVIDER_META[providerId].label} (${PROVIDER_META[providerId].badge})`}
                      >
                        {MODELS_GROUPED[providerId]
                          .filter((m) => m.status === "active")
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.displayName} — ${m.inputPriceUsdPer1M} in / $
                              {m.outputPriceUsdPer1M} out per 1M
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                  {errFor("modelId") ? (
                    <p
                      id={`${linePrefix}-model-err`}
                      className="mt-1 text-xs text-red-600 dark:text-red-400"
                    >
                      {errFor("modelId")}
                    </p>
                  ) : null}
                </div>

                {/* Requests per month */}
                <div>
                  <label
                    htmlFor={`${linePrefix}-requests`}
                    className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    <span>Requests / month</span>
                    {line.requestsPerMonth === null ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                        Needs input
                      </span>
                    ) : isInferred("requestsPerMonth") ? (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800 dark:bg-sky-900/60 dark:text-sky-200">
                        Inferred
                      </span>
                    ) : null}
                  </label>
                  <input
                    id={`${linePrefix}-requests`}
                    type="number"
                    min={1}
                    step={1}
                    value={line.requestsPerMonth ?? ""}
                    placeholder="e.g. 40000"
                    onChange={(e) =>
                      handleNumberInput(idx, "requestsPerMonth", e.target.value)
                    }
                    aria-invalid={Boolean(errFor("requestsPerMonth"))}
                    aria-describedby={
                      errFor("requestsPerMonth")
                        ? `${linePrefix}-requests-err`
                        : undefined
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  {errFor("requestsPerMonth") ? (
                    <p
                      id={`${linePrefix}-requests-err`}
                      className="mt-1 text-xs text-red-600 dark:text-red-400"
                    >
                      {errFor("requestsPerMonth")}
                    </p>
                  ) : null}
                </div>

                {/* Avg input tokens */}
                <div>
                  <label
                    htmlFor={`${linePrefix}-in-tokens`}
                    className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    <span>Avg input tokens / req</span>
                    {line.avgInputTokens === null ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                        Needs input
                      </span>
                    ) : isInferred("avgInputTokens") ? (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800 dark:bg-sky-900/60 dark:text-sky-200">
                        Inferred
                      </span>
                    ) : null}
                  </label>
                  <input
                    id={`${linePrefix}-in-tokens`}
                    type="number"
                    min={1}
                    step={1}
                    value={line.avgInputTokens ?? ""}
                    placeholder="e.g. 2500"
                    onChange={(e) =>
                      handleNumberInput(idx, "avgInputTokens", e.target.value)
                    }
                    aria-invalid={Boolean(errFor("avgInputTokens"))}
                    aria-describedby={
                      errFor("avgInputTokens")
                        ? `${linePrefix}-in-tokens-err`
                        : undefined
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  {errFor("avgInputTokens") ? (
                    <p
                      id={`${linePrefix}-in-tokens-err`}
                      className="mt-1 text-xs text-red-600 dark:text-red-400"
                    >
                      {errFor("avgInputTokens")}
                    </p>
                  ) : null}
                </div>

                {/* Avg output tokens */}
                <div>
                  <label
                    htmlFor={`${linePrefix}-out-tokens`}
                    className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    <span>Avg output tokens / req</span>
                    {line.avgOutputTokens === null ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                        Needs input
                      </span>
                    ) : isInferred("avgOutputTokens") ? (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800 dark:bg-sky-900/60 dark:text-sky-200">
                        Inferred
                      </span>
                    ) : null}
                  </label>
                  <input
                    id={`${linePrefix}-out-tokens`}
                    type="number"
                    min={1}
                    step={1}
                    value={line.avgOutputTokens ?? ""}
                    placeholder="e.g. 400"
                    onChange={(e) =>
                      handleNumberInput(idx, "avgOutputTokens", e.target.value)
                    }
                    aria-invalid={Boolean(errFor("avgOutputTokens"))}
                    aria-describedby={
                      errFor("avgOutputTokens")
                        ? `${linePrefix}-out-tokens-err`
                        : undefined
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  {errFor("avgOutputTokens") ? (
                    <p
                      id={`${linePrefix}-out-tokens-err`}
                      className="mt-1 text-xs text-red-600 dark:text-red-400"
                    >
                      {errFor("avgOutputTokens")}
                    </p>
                  ) : null}
                </div>

                {/* Task type */}
                <div>
                  <label
                    htmlFor={`${linePrefix}-task`}
                    className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Task type
                  </label>
                  <select
                    id={`${linePrefix}-task`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(idx, { taskType: e.target.value as TaskType })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map((t) => (
                      <option key={t} value={t}>
                        {TASK_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quality requirement */}
                <div>
                  <label
                    htmlFor={`${linePrefix}-quality`}
                    className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Quality requirement
                  </label>
                  <select
                    id={`${linePrefix}-quality`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(idx, {
                        qualityRequirement: e.target.value as QualityRequirement,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {(
                      Object.keys(
                        QUALITY_REQUIREMENT_LABELS
                      ) as QualityRequirement[]
                    ).map((q) => (
                      <option key={q} value={q}>
                        {QUALITY_REQUIREMENT_LABELS[q]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Repeated prefix % & Batchable % */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor={`${linePrefix}-prefix`}
                      className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      Repeated prefix %
                    </label>
                    <input
                      id={`${linePrefix}-prefix`}
                      type="number"
                      min={0}
                      max={100}
                      value={line.repeatedPrefixSharePct ?? 0}
                      onChange={(e) =>
                        handleNumberInput(
                          idx,
                          "repeatedPrefixSharePct",
                          e.target.value
                        )
                      }
                      aria-invalid={Boolean(errFor("repeatedPrefixSharePct"))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`${linePrefix}-batch`}
                      className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      Can wait 24h %
                    </label>
                    <input
                      id={`${linePrefix}-batch`}
                      type="number"
                      min={0}
                      max={100}
                      value={line.batchableSharePct ?? 0}
                      onChange={(e) =>
                        handleNumberInput(idx, "batchableSharePct", e.target.value)
                      }
                      aria-invalid={Boolean(errFor("batchableSharePct"))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {lines.length > 1 ? (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeLines(lines.filter((_, i) => i !== idx))
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove line
                  </button>
                </div>
              ) : null}
            </fieldset>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700 dark:text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={allowCrossProvider}
                onChange={(e) => onToggleCrossProvider(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
              />
              <span>Allow cross-provider recommendations</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeCommittedDiscount}
                onChange={(e) => onToggleCommitted(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
              />
              <span>Include Meterline -20% committed discount</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {lines.length < 12 ? (
              <button
                type="button"
                onClick={() =>
                  onChangeLines([...lines, createBlankLine(lines.length + 1)])
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add workload line
              </button>
            ) : null}

            <button
              type="submit"
              disabled={hasUnknownRequired}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Calculate Savings
            </button>
          </div>
        </div>

        {hasUnknownRequired ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Fill in the highlighted &ldquo;Needs input&rdquo; token or request counts before running the cost engine.
            </span>
          </div>
        ) : null}

        {Object.keys(errors).length > 0 ? (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          >
            Please fix the highlighted validation errors above.
          </div>
        ) : null}
      </form>
    </section>
  );
}
