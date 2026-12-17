"use client";

import { useState } from "react";
import { formatUsd, type LeverContribution } from "@/lib/engine";

interface LeverChartProps {
  levers: LeverContribution[];
  totalMonthlySavingsUsd: number;
}

const LEVER_COLORS: Record<string, string> = {
  downgrade: "#059669",
  routing: "#0284c7",
  caching: "#7c3aed",
  batch: "#d97706",
  committed: "#0f766e",
};

export function LeverChart({
  levers,
  totalMonthlySavingsUsd,
}: LeverChartProps) {
  const [showTable, setShowTable] = useState(false);
  const maxVal = Math.max(1, ...levers.map((l) => l.savingsUsd));

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3
            id="lever-chart-heading"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Savings Breakdown by Lever
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Applied sequentially so no token is ever double-counted. Total:{" "}
            <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              {formatUsd(totalMonthlySavingsUsd)}/mo
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {showTable ? "Show visual chart" : "View accessible data table"}
        </button>
      </div>

      {!showTable ? (
        <div className="space-y-3" role="img" aria-label="Horizontal bar chart showing monthly savings per optimization lever">
          {levers.map((lever) => {
            const widthPct = Math.max(
              lever.savingsUsd > 0 ? 2 : 0,
              Math.round((lever.savingsUsd / maxVal) * 100)
            );
            const shareOfTotal =
              totalMonthlySavingsUsd > 0
                ? Math.round((lever.savingsUsd / totalMonthlySavingsUsd) * 1000) /
                  10
                : 0;
            return (
              <div key={lever.key} className="space-y-1">
                <div className="flex items-baseline justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {lever.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {formatUsd(lever.savingsUsd)}/mo ({shareOfTotal}%)
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: LEVER_COLORS[lever.key] ?? "#059669",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className={showTable ? "mt-2 overflow-x-auto" : "sr-only"}>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            Monthly savings contribution by optimization lever
          </caption>
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <th className="py-2 pr-4">Lever</th>
              <th className="py-2 pr-4 text-right">Monthly Savings</th>
              <th className="py-2 text-right">Share of Savings</th>
            </tr>
          </thead>
          <tbody>
            {levers.map((lever) => {
              const shareOfTotal =
                totalMonthlySavingsUsd > 0
                  ? Math.round((lever.savingsUsd / totalMonthlySavingsUsd) * 1000) /
                    10
                  : 0;
              return (
                <tr
                  key={lever.key}
                  className="border-b border-slate-100 last:border-0 dark:border-slate-800/70"
                >
                  <td className="py-2 pr-4 font-medium text-slate-900 dark:text-slate-100">
                    {lever.label}
                  </td>
                  <td className="py-2 pr-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatUsd(lever.savingsUsd)}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {shareOfTotal}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
