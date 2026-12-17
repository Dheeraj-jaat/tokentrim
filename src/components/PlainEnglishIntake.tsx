"use client";

import { useState } from "react";
import { Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  MAX_INTAKE_TEXT_LENGTH,
  type ExtractedWorkloadLine,
} from "@/lib/intake/schema";

interface PlainEnglishIntakeProps {
  onApplyExtractedLines: (lines: ExtractedWorkloadLine[]) => void;
  onFallbackToManual: (message: string) => void;
}

const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "120k monthly code reviews on Claude Opus 5.5 (~5k input tokens, 50% shared prompt) plus 80k internal docs RAG queries on Gemini 4 Carbon.",
];

export function PlainEnglishIntake({
  onApplyExtractedLines,
  onFallbackToManual,
}: PlainEnglishIntakeProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleExtract(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setIsError(true);
      setStatusMessage("Please write at least 10 characters describing your workload.");
      return;
    }

    setLoading(true);
    setStatusMessage(null);
    setIsError(false);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const json = (await res.json()) as
        | { ok: true; data: { lines: ExtractedWorkloadLine[]; notes?: string }; repaired: boolean }
        | { ok: false; fallback: "manual"; message: string };

      if (!json.ok) {
        setIsError(true);
        setStatusMessage(json.message);
        onFallbackToManual(json.message);
        return;
      }

      onApplyExtractedLines(json.data.lines);
      setIsError(false);
      setStatusMessage(
        `Extracted ${json.data.lines.length} workload line${json.data.lines.length === 1 ? "" : "s"}. Review and confirm highlighted inferences below before calculating.`
      );
    } catch {
      const msg =
        "Could not reach the AI intake endpoint. Please use the manual workload builder below.";
      setIsError(true);
      setStatusMessage(msg);
      onFallbackToManual(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="ai-intake-heading"
      className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-slate-50 p-5 shadow-sm dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="ai-intake-heading"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Describe your workload in plain English
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              AI only parses your description into editable fields — all cost math runs deterministically in code.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Optional • Falls back to manual
        </span>
      </div>

      <form onSubmit={handleExtract} className="space-y-3">
        <div>
          <label htmlFor="plain-english-input" className="sr-only">
            Describe your LLM workload
          </label>
          <textarea
            id="plain-english-input"
            rows={3}
            maxLength={MAX_INTAKE_TEXT_LENGTH}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>Try example:</span>
              {EXAMPLE_PROMPTS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setText(sample)}
                  className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Example {idx + 1}
                </button>
              ))}
            </div>
            <span className="font-mono tabular-nums">
              {text.length} / {MAX_INTAKE_TEXT_LENGTH}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {loading ? "Extracting fields..." : "Extract into form"}
          </button>
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Or skip straight to the manual builder below.
          </span>
        </div>

        {statusMessage ? (
          <div
            role={isError ? "alert" : "status"}
            className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              isError
                ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
            }`}
          >
            {isError ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{statusMessage}</span>
          </div>
        ) : null}
      </form>
    </section>
  );
}
