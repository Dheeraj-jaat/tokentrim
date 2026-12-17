import { NextResponse } from "next/server";
import { PRICING_CATALOG_VERSION } from "@/data/models";
import { sendPriceAlertEmail } from "@/lib/email/resend";
import { analyzeWorkload } from "@/lib/engine";
import { getRepository } from "@/lib/storage/repository";

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const repo = getRepository();
    const subscribers = await repo.listPriceAlertSubscribers(
      PRICING_CATALOG_VERSION
    );

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
      new URL(req.url).origin;

    let notified = 0;
    for (const { lead, report } of subscribers) {
      const recalculated = analyzeWorkload(report.workload);
      const prev = report.report.monthlySavingsUsd;
      const next = recalculated.monthlySavingsUsd;
      const absDelta = Math.abs(next - prev);
      const pctDelta = prev > 0 ? absDelta / prev : next > 0 ? 1 : 0;

      // Notify only when savings changed materially (>= $5/mo or >= 10%)
      if (absDelta >= 5 || pctDelta >= 0.1) {
        const outcome = await sendPriceAlertEmail({
          to: lead.email,
          reportUrl: `${origin}/r/${report.id}`,
          unsubscribeUrl: `${origin}/api/alerts/unsubscribe?token=${encodeURIComponent(lead.id)}`,
          previousMonthlySavingsUsd: prev,
          newMonthlySavingsUsd: next,
          catalogVersion: PRICING_CATALOG_VERSION,
        });
        if (outcome.sent) notified += 1;
      }

      await repo.markLeadAlerted(lead.id, PRICING_CATALOG_VERSION);
    }

    return NextResponse.json({
      ok: true,
      checked: subscribers.length,
      notified,
      catalogVersion: PRICING_CATALOG_VERSION,
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Price alert job failed." },
      { status: 500 }
    );
  }
}
