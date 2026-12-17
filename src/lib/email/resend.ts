import { Resend } from "resend";
import { formatUsd } from "@/lib/engine";

export interface EmailSendOutcome {
  sent: boolean;
  skippedReason?: string;
}

export async function sendReportSavedEmail(params: {
  to: string;
  reportUrl: string;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  leadType: "save_report" | "price_alert" | "meterline_call";
}): Promise<EmailSendOutcome> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "TokenTrim <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, skippedReason: "resend_not_configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const subject =
      params.leadType === "price_alert"
        ? "TokenTrim price-drop alerts enabled for your LLM stack"
        : `Your TokenTrim LLM cost report (${formatUsd(params.annualSavingsUsd)}/yr potential savings)`;

    const bodyText = [
      "Hi,",
      "",
      params.leadType === "price_alert"
        ? "You're subscribed to TokenTrim price-drop alerts for your saved LLM workload."
        : `Your TokenTrim cost report is ready (${formatUsd(params.monthlySavingsUsd)}/mo | ${formatUsd(params.annualSavingsUsd)}/yr estimated savings).`,
      "",
      `View your report anytime: ${params.reportUrl}`,
      "",
      params.leadType === "meterline_call"
        ? "A Meterline engineer can walk through committed capacity (-20%) and smart routing for your stack. Reply to this email to pick a 15-minute slot."
        : "No login required. Share the link with your team whenever you want to revisit your numbers.",
      "",
      "— TokenTrim by Meterline",
    ].join("\n");

    const result = await resend.emails.send({
      from,
      to: params.to,
      subject,
      text: bodyText,
    });

    if (result.error) {
      return { sent: false, skippedReason: result.error.message };
    }
    return { sent: true };
  } catch {
    return { sent: false, skippedReason: "resend_request_failed" };
  }
}

export async function sendPriceAlertEmail(params: {
  to: string;
  reportUrl: string;
  unsubscribeUrl: string;
  previousMonthlySavingsUsd: number;
  newMonthlySavingsUsd: number;
  catalogVersion: string;
}): Promise<EmailSendOutcome> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "TokenTrim <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, skippedReason: "resend_not_configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const delta = params.newMonthlySavingsUsd - params.previousMonthlySavingsUsd;
    const text = [
      `LLM API pricing updated (${params.catalogVersion}).`,
      "",
      `Your estimated monthly savings moved from ${formatUsd(params.previousMonthlySavingsUsd)}/mo to ${formatUsd(params.newMonthlySavingsUsd)}/mo (${delta >= 0 ? "+" : ""}${formatUsd(delta)}/mo).`,
      "",
      `Review your updated breakdown: ${params.reportUrl}`,
      `Unsubscribe from price alerts: ${params.unsubscribeUrl}`,
    ].join("\n");

    const result = await resend.emails.send({
      from,
      to: params.to,
      subject: `TokenTrim price alert: ${formatUsd(params.newMonthlySavingsUsd)}/mo savings on updated catalog`,
      text,
    });

    if (result.error) {
      return { sent: false, skippedReason: result.error.message };
    }
    return { sent: true };
  } catch {
    return { sent: false, skippedReason: "resend_request_failed" };
  }
}
