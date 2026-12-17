"use client";

import { useState } from "react";
import { analyzeLine, formatUsd } from "@/lib/engine";
import { MODELS, type ProviderId } from "@/data/models";

const ACTIVE_MODELS = MODELS.filter((m) => m.status === "active");

export default function EmbedWidgetPage() {
  const [modelId, setModelId] = useState("gpt-6.3-astra");
  const [requestsPerMonth, setRequestsPerMonth] = useState(50_000);
  const model = ACTIVE_MODELS.find((m) => m.id === modelId) ?? ACTIVE_MODELS[0];

  const result = analyzeLine({
    id: "embed-1",
    label: "Widget Estimate",
    provider: model.provider as ProviderId,
    modelId: model.id,
    requestsPerMonth,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixSharePct: 50,
    batchableSharePct: 20,
  });

  return (
    <div className="min-h-screen bg-white p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 p-4 shadow-sm dark:border-slate-800">
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          TokenTrim Mini Calculator
        </p>
        <div className="mt-3 space-y-2.5 text-xs">
          <div>
            <label htmlFor="embed-model" className="mb-1 block font-medium">
              Current Model
            </label>
            <select
              id="embed-model"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
            >
              {ACTIVE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName} (${m.inputPriceUsdPer1M}/${m.outputPriceUsdPer1M})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="embed-reqs" className="mb-1 block font-medium">
              Requests / month
            </label>
            <input
              id="embed-reqs"
              type="number"
              min={1000}
              step={5000}
              value={requestsPerMonth}
              onChange={(e) =>
                setRequestsPerMonth(Math.max(1000, Number(e.target.value) || 1000))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-slate-900 p-3 text-white">
          <p className="text-[11px] text-slate-300">Estimated annual savings</p>
          <p className="font-mono text-xl font-bold text-emerald-400">
            {formatUsd(result.annualSavingsUsd)}/yr ({result.savingsPct}%)
          </p>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-xs font-semibold text-emerald-300 underline"
          >
            Run full multi-line audit on TokenTrim →
          </a>
        </div>
      </div>
    </div>
  );
}
