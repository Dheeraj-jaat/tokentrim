import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { ResultsView } from "@/components/ResultsView";
import { formatUsd } from "@/lib/engine";
import { getRepository } from "@/lib/storage/repository";
import { toPublicReport } from "@/lib/storage/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{10,32}$/.test(id)) {
    return { title: "Report Not Found — TokenTrim" };
  }

  const record = await getRepository().getReportById(id);
  if (!record) {
    return { title: "Report Not Found — TokenTrim" };
  }

  const pub = toPublicReport(record);
  const annual = formatUsd(pub.report.annualSavingsUsd);
  const current = formatUsd(pub.report.currentMonthlyCostUsd);
  const optimized = formatUsd(pub.report.optimizedMonthlyCostUsd);

  const title = `${annual}/yr LLM Savings Report — TokenTrim by Meterline`;
  const description = `Monthly LLM spend reduced from ${current} to ${optimized} (${pub.report.savingsPct}% savings) across ${pub.report.lines.length} workload line${pub.report.lines.length === 1 ? "" : "s"}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{10,32}$/.test(id)) {
    notFound();
  }

  const record = await getRepository().getReportById(id);
  if (!record) {
    notFound();
  }

  const pub = toPublicReport(record);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <span>
          Public sanitized report • Personal email and company details are stripped.
        </span>
        <span className="font-mono">
          Catalog {pub.pricesVersion} • {pub.createdAtIso.slice(0, 10)}
        </span>
      </div>

      <ResultsView
        report={pub.report}
        reportId={pub.id}
        isPublicView={true}
      />
    </>
  );
}

export default function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Run yours free <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900" />
          }
        >
          <PublicReportContent params={params} />
        </Suspense>

        <section className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-900 dark:bg-emerald-950/40">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Want to audit your own LLM API bill?
          </h2>
          <p className="mx-auto mt-1 max-w-xl text-xs text-slate-600 dark:text-slate-400">
            Enter your models, token lengths, and quality constraints in 60 seconds. Free, deterministic, and no login required.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Run yours free <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
