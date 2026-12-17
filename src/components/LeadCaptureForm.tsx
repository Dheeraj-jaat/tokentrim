"use client";

import { useState } from "react";
import { Mail, CheckCircle2, PhoneCall, Bell } from "lucide-react";
import { SPEND_BANDS, SPEND_BAND_LABELS } from "@/lib/validation/leads";

interface LeadCaptureFormProps {
  reportId: string | null;
  ensureReportSaved: () => Promise<string | null>;
  defaultType: "save_report" | "price_alert" | "meterline_call";
  heading: string;
  description: string;
  ctaLabel: string;
}

export function LeadCaptureForm({
  reportId,
  ensureReportSaved,
  defaultType,
  heading,
  description,
  ctaLabel,
}: LeadCaptureFormProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<string>("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOutcome, setSavedOutcome] = useState<{
    emailSent: boolean;
    reportUrl: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!consent) {
      setError("Please check the consent box to save and email your report.");
      return;
    }

    setSubmitting(true);
    try {
      const resolvedId = reportId ?? (await ensureReportSaved());
      if (!resolvedId) {
        setError("Could not create a report link first. Please try again.");
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: resolvedId,
          email,
          company: company || undefined,
          role: role || undefined,
          spendBand: spendBand || undefined,
          leadType: defaultType,
          consent,
          website,
        }),
      });

      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        emailSent?: boolean;
        reportUrl?: string;
      };

      if (!res.ok || !json.ok) {
        setError(json.message ?? "Could not save your report right now.");
        return;
      }

      setSavedOutcome({
        emailSent: Boolean(json.emailSent),
        reportUrl: json.reportUrl ?? `/r/${resolvedId}`,
      });
    } catch {
      setError("Network error while saving your report.");
    } finally {
      setSubmitting(false);
    }
  }

  const Icon =
    defaultType === "meterline_call"
      ? PhoneCall
      : defaultType === "price_alert"
        ? Bell
        : Mail;

  if (savedOutcome) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold">
              {defaultType === "price_alert"
                ? "Price-drop alert enabled!"
                : defaultType === "meterline_call"
                  ? "Report saved & Meterline architecture review requested!"
                  : "Report saved!"}
            </p>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">
              {savedOutcome.emailSent
                ? "We emailed your permanent report link via Resend."
                : "Your permanent report URL is ready (email delivery skipped because Resend is not configured in this environment)."}
            </p>
            <a
              href={savedOutcome.reportUrl}
              className="inline-block pt-1 font-mono text-xs font-semibold underline"
            >
              Open permanent link: {savedOutcome.reportUrl}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="lead-capture-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-3 flex items-start gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h3
            id="lead-capture-heading"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {heading}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {/* Honeypot — hidden from real users */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="lead-website">Website</label>
          <input
            id="lead-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lead-email"
              className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              Email address *
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="lead-spend-band"
              className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              Monthly LLM spend (optional)
            </label>
            <select
              id="lead-spend-band"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map((band) => (
                <option key={band} value={band}>
                  {SPEND_BAND_LABELS[band]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="lead-company"
              className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              Company (optional, never shown publicly)
            </label>
            <input
              id="lead-company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme AI"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="lead-role"
              className="mb-1 block text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              Role (optional)
            </label>
            <input
              id="lead-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="VP Engineering / CTO"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-emerald-700"
          />
          <span>
            Save my workload report and email me the link. My email and company are kept private and never appear on the public share URL.
          </span>
        </label>

        {error ? (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {submitting ? "Saving..." : ctaLabel}
        </button>
      </form>
    </section>
  );
}
