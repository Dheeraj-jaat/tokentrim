import Link from "next/link";
import { OptimizerApp } from "@/components/OptimizerApp";

export default function HomePage() {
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
            <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline dark:bg-slate-800 dark:text-slate-400">
              by Meterline
            </span>
          </Link>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Link
              href="/catalog"
              className="underline decoration-slate-300 underline-offset-4 hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              7 Providers • Verified 2026 Catalog
            </Link>
            <span className="hidden rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800 sm:inline dark:bg-emerald-950 dark:text-emerald-300">
              No login required
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <section className="mb-8 space-y-3">
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-100">
            Cut your LLM API bill without guessing quality.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            Audit your OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Groq, and Together workloads in 60 seconds. See safe model downgrades, routing, prompt caching, and batch savings—before entering an email.
          </p>
        </section>

        <OptimizerApp />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <p>
            TokenTrim by Meterline (fictional company). Deterministic cost math; zero LLM guesswork in pricing.
          </p>
          <p>
            Email is requested only if you choose to save or share a report.
          </p>
        </div>
      </footer>
    </div>
  );
}
