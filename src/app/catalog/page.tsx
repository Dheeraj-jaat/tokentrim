import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { MODELS, PRICING_CATALOG_VERSION, PROVIDER_META } from "@/data/models";
import { MODEL_TASK_TIERS, TASK_TYPE_LABELS, type TaskType } from "@/data/tiers";

const TASK_KEYS: TaskType[] = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
];

export const metadata = {
  title: "Pricing & Quality Tier Catalog — TokenTrim by Meterline",
  description:
    "Verified 2026 LLM API rates, prompt caching minimums, batch discounts, and task quality tiers across 7 providers.",
};

export default function CatalogPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 font-mono text-xs text-white">
              TT
            </span>
            <span className="text-base text-slate-900 dark:text-slate-100">
              TokenTrim
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Optimizer
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <section className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Catalog Version {PRICING_CATALOG_VERSION}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Verified Pricing, Cache &amp; Batch Rules, and Quality Tiers
          </h1>
          <p className="max-w-3xl text-sm text-slate-600 dark:text-slate-400">
            Every calculation in TokenTrim uses these published USD per-1M-token rates and task-specific capability grades. Retired aliases are flagged and excluded from savings claims.
          </p>
        </section>

        <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="px-4 py-3">Provider / Model</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3 text-right">Input / 1M</th>
                <th className="px-4 py-3 text-right">Output / 1M</th>
                <th className="px-4 py-3">Prompt Caching</th>
                <th className="px-4 py-3">Batch / Async</th>
                <th className="px-4 py-3">Source</th>
              </tr>
            </thead>
            <tbody>
              {MODELS.map((m) => (
                <tr
                  key={m.id}
                  className="border-b border-slate-100 last:border-0 dark:border-slate-800/70"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {m.displayName}
                      {m.status === "retired" ? (
                        <span className="ml-1.5 rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-700 dark:bg-red-950 dark:text-red-300">
                          Retired
                        </span>
                      ) : null}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {PROVIDER_META[m.provider].label} • {m.id}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-700 dark:text-slate-300">
                    {m.sizeTier}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    ${m.inputPriceUsdPer1M.toFixed(3).replace(/\.?0+$/, "")}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    ${m.outputPriceUsdPer1M.toFixed(3).replace(/\.?0+$/, "")}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {m.cache.supported && m.cache.readPriceUsdPer1M !== null
                      ? `$${m.cache.readPriceUsdPer1M} read (min ${m.cache.minPrefixTokens?.toLocaleString() ?? 0} tok)`
                      : "Not supported"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {m.batch.supported
                      ? `${m.batch.discountPct}% off (${m.batch.mode === "off_peak_window" ? "Off-peak" : "Batch API"}${m.batch.stacksWithCache ? ", stacks" : ""})`
                      : "Not modeled"}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={m.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 underline dark:text-emerald-400"
                    >
                      {m.checkedOn}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Task Capability Matrix
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <th className="px-4 py-3">Model ID</th>
                  {TASK_KEYS.map((t) => (
                    <th key={t} className="px-3 py-3">
                      {TASK_TYPE_LABELS[t]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MODELS.filter((m) => m.status === "active").map((m) => {
                  const row = MODEL_TASK_TIERS[m.id];
                  return (
                    <tr
                      key={m.id}
                      className="border-b border-slate-100 last:border-0 dark:border-slate-800/70"
                    >
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                        {m.id}
                      </td>
                      {TASK_KEYS.map((t) => (
                        <td
                          key={t}
                          className="px-3 py-2.5 capitalize text-slate-600 dark:text-slate-400"
                        >
                          {row?.[t]?.replace("_", " ") ?? "—"}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Is my data stored?
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Drafts stay in your browser&apos;s localStorage. Reports are stored only if you create a shareable link or submit an email after results—and public `/r/[id]` URLs always strip email, company, and role.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                How accurate is this?
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                All math is deterministic integer micro-dollar arithmetic using verified provider rate cards. We also display a conservative-to-optimistic band so assumptions stay transparent.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
