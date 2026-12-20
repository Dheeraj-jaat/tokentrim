"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";
import type { WorkloadLineInput } from "@/lib/engine";
import {
  ANTHROPIC_DEFAULT_MAPPING,
  extractCsvHeaders,
  MAX_CSV_BYTES,
  OPENAI_DEFAULT_MAPPING,
  parseUsageCsv,
  type CsvColumnMapping,
} from "@/lib/import/csvImport";

interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportLines: (lines: WorkloadLineInput[]) => void;
}

export function CsvImportModal({
  open,
  onClose,
  onImportLines,
}: CsvImportModalProps) {
  const [csvText, setCsvText] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<CsvColumnMapping>(OPENAI_DEFAULT_MAPPING);
  const [error, setError] = useState<string | null>(null);
  const [previewInfo, setPreviewInfo] = useState<string | null>(null);

  if (!open) return null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    setPreviewInfo(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      setError("CSV file exceeds 2 MB size limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? "");
      setCsvText(content);
      const parsedHeaders = extractCsvHeaders(content);
      setHeaders(parsedHeaders);

      const lower = parsedHeaders.map((h) => h.toLowerCase());
      if (lower.includes("input_tokens") && lower.includes("output_tokens")) {
        setMapping(ANTHROPIC_DEFAULT_MAPPING);
      } else if (lower.includes("n_context_tokens_total")) {
        setMapping(OPENAI_DEFAULT_MAPPING);
      } else if (parsedHeaders.length >= 3) {
        setMapping({
          modelColumn: parsedHeaders[0] ?? "model",
          inputTokensColumn: parsedHeaders[1] ?? "input_tokens",
          outputTokensColumn: parsedHeaders[2] ?? "output_tokens",
          requestsColumn: parsedHeaders[3],
        });
      }
    };
    reader.readAsText(file);
  }

  function handleImport() {
    setError(null);
    try {
      const summary = parseUsageCsv(csvText, mapping);
      if (summary.lines.length === 0) {
        setError(
          summary.unmatchedModels.length > 0
            ? `No active catalog models matched (${summary.unmatchedModels.slice(0, 3).join(", ")}).`
            : "No valid usage rows found."
        );
        return;
      }
      if (summary.unmatchedModels.length > 0) {
        setPreviewInfo(
          `Imported ${summary.lines.length} model lines; skipped unmatched IDs: ${summary.unmatchedModels.join(", ")}`
        );
      }
      onImportLines(summary.lines);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not parse CSV.");
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h3
            id="csv-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Import Console Usage CSV
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CSV import dialog"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-slate-600 dark:text-slate-400">
          Parsed locally in your browser (max 2 MB). Supports OpenAI and Anthropic usage exports with configurable column mapping.
        </p>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                const sample = [
                  "date,model,n_requests,n_context_tokens_total,n_generated_tokens_total",
                  "2026-12-01,gpt-6.3-astra,40000,128000000,18000000",
                  "2026-12-02,claude-sonnet-5-5,200000,180000000,12000000",
                ].join("\n");
                setCsvText(sample);
                setHeaders(extractCsvHeaders(sample));
                setMapping(OPENAI_DEFAULT_MAPPING);
                setError(null);
                setPreviewInfo("Loaded sample OpenAI/Anthropic-style usage export. Review columns below and click Populate form.");
              }}
              className="text-xs font-semibold text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
            >
              Load sample usage CSV
            </button>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/50">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Choose CSV file (.csv)</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {headers.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="mb-1 block font-medium">Model column</label>
                <select
                  value={mapping.modelColumn}
                  onChange={(e) =>
                    setMapping({ ...mapping, modelColumn: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950"
                >
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">Requests column</label>
                <select
                  value={mapping.requestsColumn ?? ""}
                  onChange={(e) =>
                    setMapping({
                      ...mapping,
                      requestsColumn: e.target.value || undefined,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">(1 per row)</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">Input tokens column</label>
                <select
                  value={mapping.inputTokensColumn}
                  onChange={(e) =>
                    setMapping({ ...mapping, inputTokensColumn: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950"
                >
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">Output tokens column</label>
                <select
                  value={mapping.outputTokensColumn}
                  onChange={(e) =>
                    setMapping({
                      ...mapping,
                      outputTokensColumn: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950"
                >
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          {previewInfo ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              {previewInfo}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!csvText}
              onClick={handleImport}
              className="rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Populate form
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
