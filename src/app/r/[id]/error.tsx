"use client";

import Link from "next/link";

export default function PublicReportError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Could not load this report
        </h1>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
          The report link may be invalid or the database is temporarily unavailable.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-200"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Run yours free
          </Link>
        </div>
      </div>
    </div>
  );
}
