import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { analyzeWorkload } from "@/lib/engine";
import { readJsonBodyWithLimit } from "@/lib/security/bodySize";
import { getClientIp } from "@/lib/security/ip";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { getRepository } from "@/lib/storage/repository";
import { toPublicReport, type StoredReportRecord } from "@/lib/storage/types";
import { workloadInputSchema } from "@/lib/validation/workload";

const MAX_REPORT_BODY_BYTES = 32 * 1024;

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit("reports", ip);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: "Rate limit exceeded. Please try again shortly." },
      { status: 429 }
    );
  }

  const body = await readJsonBodyWithLimit(req, MAX_REPORT_BODY_BYTES);
  if (!body.ok) {
    return NextResponse.json(
      { ok: false, message: body.message },
      { status: body.status }
    );
  }

  const parsed = workloadInputSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid workload input.",
      },
      { status: 400 }
    );
  }

  try {
    const report = analyzeWorkload(parsed.data);
    const id = nanoid(16);
    const record: StoredReportRecord = {
      id,
      workload: parsed.data,
      report,
      assumptions: report.assumptions,
      pricesVersion: report.catalogVersion,
      monthlySavingsUsd: report.monthlySavingsUsd,
      createdAtIso: report.analyzedAtIso,
    };

    const repo = getRepository();
    await repo.saveReport(record);

    return NextResponse.json(
      { ok: true, id, report: toPublicReport(record) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "Unable to save report right now." },
      { status: 500 }
    );
  }
}
