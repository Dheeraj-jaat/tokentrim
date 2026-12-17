import { NextResponse } from "next/server";
import { sendReportSavedEmail } from "@/lib/email/resend";
import { readJsonBodyWithLimit } from "@/lib/security/bodySize";
import { getClientIp } from "@/lib/security/ip";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { getRepository } from "@/lib/storage/repository";
import { createLeadSchema } from "@/lib/validation/leads";

const MAX_LEAD_BODY_BYTES = 8 * 1024;

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit("leads", ip);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: "Too many submissions. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await readJsonBodyWithLimit(req, MAX_LEAD_BODY_BYTES);
  if (!body.ok) {
    return NextResponse.json(
      { ok: false, message: body.message },
      { status: body.status }
    );
  }

  const parsed = createLeadSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid submission.",
      },
      { status: 400 }
    );
  }

  // Honeypot check: silently accept to avoid tipping off bots
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({
      ok: true,
      emailSent: false,
      reportUrl: `/r/${parsed.data.reportId}`,
    });
  }

  try {
    const repo = getRepository();
    const reportRecord = await repo.getReportById(parsed.data.reportId);
    if (!reportRecord) {
      return NextResponse.json(
        { ok: false, message: "Report not found." },
        { status: 404 }
      );
    }

    const { website: _honeypot, ...leadInput } = parsed.data;
    void _honeypot;
    const { deduplicated } = await repo.upsertLead(leadInput);

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
      new URL(req.url).origin;
    const reportUrl = `${origin}/r/${reportRecord.id}`;

    const emailOutcome = await sendReportSavedEmail({
      to: leadInput.email,
      reportUrl,
      monthlySavingsUsd: reportRecord.report.monthlySavingsUsd,
      annualSavingsUsd: reportRecord.report.annualSavingsUsd,
      leadType: leadInput.leadType,
    });

    return NextResponse.json({
      ok: true,
      deduplicated,
      emailSent: emailOutcome.sent,
      reportUrl: `/r/${reportRecord.id}`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Could not save your details right now." },
      { status: 500 }
    );
  }
}
