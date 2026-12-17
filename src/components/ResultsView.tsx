"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FlaskConical,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { formatUsd, type WorkloadReport } from "@/lib/engine";
import { LeadCaptureForm } from "./LeadCaptureForm";

const LazyLeverChart = dynamic(
  () => import("./LeverChart").then((m) => m.LeverChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900" />
    ),
  }
);

interface ResultsViewProps {
  report: WorkloadReport;
  reportId: string | null;
  isPublicView?: boolean;
  onEnsureSaved?: () => Promise<string | null>;
}

export function ResultsView({
  report,
  reportId,
  isPublicView = false,
  onEnsureSaved,
}: ResultsViewProps) {
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savingLink, setSavingLink] = useState(false);
  const [spotPrompt, setSpotPrompt] = useState("");
  const [spotLoading, setSpotLoading] = useState(false);
  const [spotResult, setSpotResult] = useState<{
    message?: string;
    current?: { ok: boolean; text?: string; reason?: string };
    recommended?: { ok: boolean; text?: string; reason?: string };
  } | null>(null);

  const sharePath = reportId ? `/r/${reportId}` : null;

  async function handleCopyShareLink() {
    let targetId = reportId;
    if (!targetId && onEnsureSaved) {
      setSavingLink(true);
      targetId = await onEnsureSaved();
      setSavingLink(false);
    }
    if (!targetId) return;
    const url = `${window.location.origin}/r/${targetId}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleTweet() {
    let targetId = reportId;
    if (!targetId && onEnsureSaved) {
      setSavingLink(true);
      targetId = await onEnsureSaved();
      setSavingLink(false);
    }
    const url = targetId
      ? `${window.location.origin}/r/${targetId}`
      : window.location.origin;
    const text = `We ran our LLM stack through TokenTrim and found ${formatUsd(report.annualSavingsUsd)}/yr in potential savings (${report.savingsPct}% reduction). Check yours:`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleSpotCheck(e: React.FormEvent) {
    e.preventDefault();
    const firstLine = report.lines[0];
    if (!firstLine || spotPrompt.trim().length < 5) return;
    setSpotLoading(true);
    setSpotResult(null);
    try {
      const res = await fetch("/api/spot-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: spotPrompt.trim(),
          currentModelId: firstLine.currentModelId,
          recommendedModelId: firstLine.recommendedPrimaryModelId,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        current?: { ok: boolean; text?: string; reason?: string };
        recommended?: { ok: boolean; text?: string; reason?: string };
      };
      setSpotResult(json);
    } catch {
      setSpotResult({ message: "Spot-check request failed." });
    } finally {
      setSpotLoading(false);
    }
  }

  const leadHeading =
    report.ctaTier === "high_savings"
      ? `Unlock ${formatUsd(report.annualSavingsUsd)}/yr with Meterline`
      : report.ctaTier === "low_savings"
        ? "Get notified when model prices drop for your stack"
        : "Save & email your cost report";

  const leadDescription =
    report.ctaTier === "high_savings"
      ? "Workloads saving >$1,000/mo qualify for a 15-minute Meterline engineering walkthrough + flat 20% committed-use API capacity."
      : report.ctaTier === "low_savings"
        ? "Your current setup is already close to optimal (<$50/mo left on the table). Leave your email and we will alert you only if provider price cuts create meaningful savings."
        : "Get a permanent link to this report in your inbox—no login required.";

  const leadCta =
    report.ctaTier === "high_savings"
      ? "Book Meterline call & email report"
      : report.ctaTier === "low_savings"
        ? "Tell me when prices drop"
        : "Email me this report";

  const leadDefaultType =
    report.ctaTier === "high_savings"
      ? "meterline_call"
      : report.ctaTier === "low_savings"
        ? "price_alert"
        : "save_report";

  return (
    <div className="space-y-6">
      {/* Headline Summary Card */}
      <section
        aria-labelledby="results-headline"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-6 text-white shadow-lg dark:border-slate-800"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              TokenTrim Cost Audit • Catalog {report.catalogVersion}
            </p>
            <h2 id="results-headline" className="mt-1 text-2xl font-bold sm:text-3xl">
              {report.ctaTier === "low_savings"
                ? "Your LLM stack is already lean."
                : `Save ${formatUsd(report.annualSavingsUsd)}/year (${report.savingsPct}%)`}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Estimated monthly savings range (conservative to optimistic):{" "}
              <span className="font-mono font-semibold text-emerald-300">
                {formatUsd(report.scenarios.conservativeSavingsUsd)} –{" "}
                {formatUsd(report.scenarios.optimisticSavingsUsd)}/mo
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              disabled={savingLink}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Link copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  {savingLink
                    ? "Generating link..."
                    : sharePath
                      ? "Copy public link"
                      : "Create shareable link"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleTweet}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share on X
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-300">Current monthly spend</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatUsd(report.currentMonthlyCostUsd)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <p className="text-xs text-emerald-200">Optimized monthly spend</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-300 sm:text-3xl">
              {formatUsd(report.optimizedMonthlyCostUsd)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-300">Annualized savings</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400 sm:text-3xl">
              {formatUsd(report.annualSavingsUsd)}
            </p>
          </div>
        </div>

        {sharePath && !isPublicView ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-300">
            <ExternalLink className="h-3.5 w-3.5 text-emerald-400" />
            <span>Public report URL (email &amp; company stripped):</span>
            <a href={sharePath} className="font-mono underline text-emerald-300">
              {sharePath}
            </a>
          </div>
        ) : null}
      </section>

      {/* Honest High-Savings or Low-Savings Callout */}
      {report.ctaTier === "high_savings" ? (
        <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/90 p-5 dark:border-emerald-600 dark:bg-emerald-950/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                High-Impact Savings (&gt; $1,000/month)
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Capture {formatUsd(report.monthlySavingsUsd)}/mo faster with Meterline Gateway
              </h3>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                Meterline pairs automatic task routing with flat 20% committed-use API capacity across OpenAI, Anthropic, and Gemini—zero code rewrites.
              </p>
            </div>
            <a
              href={isPublicView ? "/" : "#save-report-section"}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              {isPublicView ? "Audit your own stack" : "Book 15-min review"}{" "}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      ) : report.ctaTier === "low_savings" ? (
        <div className="rounded-2xl border border-slate-300 bg-slate-100 p-5 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
            Honest Verdict (&lt; $50/month savings)
          </p>
          <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
            You&apos;re already running an efficient model tier for this volume. We don&apos;t inflate numbers—sign up below to get notified only when provider price drops unlock real savings.
          </p>
        </div>
      ) : null}

      {/* Lever Chart */}
      <LazyLeverChart
        levers={report.leverTotals}
        totalMonthlySavingsUsd={report.monthlySavingsUsd}
      />

      {/* Per-Line Breakdown + Top 3 Model Comparison */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-4">
        <h3
          id="line-breakdown-heading"
          className="text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          Per-Workload Recommendations
        </h3>

        {report.lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {line.label}
                </h4>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {line.currentModelName}
                  </span>{" "}
                  ({formatUsd(line.currentMonthlyCostUsd)}/mo) →{" "}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {line.recommendedPrimaryModelName}
                    {line.routingEasyModelName
                      ? ` + ${line.routingEasySharePct}% routed to ${line.routingEasyModelName}`
                      : ""}
                  </span>{" "}
                  ({formatUsd(line.optimizedMonthlyCostUsd)}/mo)
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  -{formatUsd(line.monthlySavingsUsd)}/mo
                </p>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {formatUsd(line.annualSavingsUsd)}/yr ({line.savingsPct}%)
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-800 dark:text-slate-200">
              {line.oneSentenceReason}
            </p>

            {/* Top 3 Model Options */}
            {line.topThreeModels.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-3">Top Option</th>
                      <th className="py-2 pr-3">Quality Grade</th>
                      <th className="py-2 pr-3 text-right">Base List Cost</th>
                      <th className="py-2">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody>
                    {line.topThreeModels.map((opt) => (
                      <tr
                        key={opt.modelId}
                        className="border-b border-slate-100 last:border-0 dark:border-slate-800/70"
                      >
                        <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                          {opt.displayName}
                          {opt.isRecommendedPrimary ? (
                            <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                              Recommended
                            </span>
                          ) : null}
                          {opt.isCurrent ? (
                            <span className="ml-1.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              Current
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2 pr-3 capitalize text-slate-600 dark:text-slate-400">
                          {opt.capabilityGrade.replace("_", " ")}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatUsd(opt.monthlyCostUsd)}/mo
                        </td>
                        <td className="py-2 text-slate-600 dark:text-slate-400">
                          {opt.tradeoff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </article>
        ))}
      </section>

      {/* Collapsible Assumptions Drawer */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setAssumptionsOpen((o) => !o)}
          aria-expanded={assumptionsOpen}
          className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            How we calculated this (Assumptions &amp; Lever Order)
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${assumptionsOpen ? "rotate-180" : ""}`}
          />
        </button>
        {assumptionsOpen ? (
          <div className="space-y-2 border-t border-slate-200 px-5 py-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <p>
              <strong>Sequential lever order:</strong> 1) Model Downgrade → 2) Smart Routing → 3) Prompt Caching → 4) Batch / Off-Peak Pricing → 5) Meterline Committed Capacity (-{report.assumptions.committedDiscountPct}%). Each lever operates strictly on residual spend so replaced models never accrue phantom caching or batch savings.
            </p>
            <p>
              <strong>Prompt caching assumptions:</strong> Base hit rate is {report.assumptions.baseCacheHitRateLongTtlPct}% ({report.assumptions.baseCacheHitRateShortTtlPct}% for 5-minute TTLs like Anthropic), enforces provider minimum prefix lengths (1,024 tokens OpenAI/Anthropic/Mistral, 4,096 Gemini 4, 64 DeepSeek), and includes cache-write surcharges on misses.
            </p>
            <p>
              <strong>Batch &amp; stacking rules:</strong> Anthropic stacks 50% batch discounts with cached tokens; OpenAI, Google, Mistral, and Groq discount uncached tokens without double-counting cache hits; DeepSeek models its 50% off-peak window.
            </p>
            <p>
              <strong>Meterline committed capacity:</strong> Flat {report.assumptions.committedDiscountPct}% discount applied last on residual list spend (toggleable in the form). Pricing catalog version: <code className="font-mono">{report.catalogVersion}</code>.
            </p>
          </div>
        ) : null}
      </section>

      {/* Bonus Live Spot-Check (only on interactive calculator view) */}
      {!isPublicView && report.lines[0] && report.lines[0].recommendedPrimaryModelId !== report.lines[0].currentModelId ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Live Spot-Check (Optional Bonus)
            </h3>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              1,000 char max • shared daily cap
            </span>
          </div>
          <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">
            Test one real prompt side-by-side on{" "}
            <strong>{report.lines[0].currentModelName}</strong> vs{" "}
            <strong>{report.lines[0].recommendedPrimaryModelName}</strong>.
          </p>
          <form onSubmit={handleSpotCheck} className="space-y-2.5">
            <textarea
              rows={2}
              maxLength={1000}
              value={spotPrompt}
              onChange={(e) => setSpotPrompt(e.target.value)}
              placeholder="Paste a short sample prompt (max 1,000 chars)..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              disabled={spotLoading || spotPrompt.trim().length < 5}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {spotLoading ? "Running spot-check..." : "Compare side-by-side"}
            </button>
          </form>
          {spotResult ? (
            <div className="mt-3 space-y-2 text-xs">
              {spotResult.message ? (
                <p className="text-amber-700 dark:text-amber-300">{spotResult.message}</p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <p className="font-semibold">{report.lines[0].currentModelName}</p>
                    <p className="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                      {spotResult.current?.ok
                        ? spotResult.current.text
                        : spotResult.current?.reason}
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 p-3 dark:border-emerald-900">
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {report.lines[0].recommendedPrimaryModelName}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                      {spotResult.recommended?.ok
                        ? spotResult.recommended.text
                        : spotResult.recommended?.reason}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Email / Lead Capture (ONLY after results are shown) */}
      {!isPublicView && onEnsureSaved ? (
        <div id="save-report-section">
          <LeadCaptureForm
            reportId={reportId}
            ensureReportSaved={onEnsureSaved}
            defaultType={leadDefaultType}
            heading={leadHeading}
            description={leadDescription}
            ctaLabel={leadCta}
          />
        </div>
      ) : null}
    </div>
  );
}
