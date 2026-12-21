import { ImageResponse } from "next/og";
import { formatUsd } from "@/lib/engine";
import { getRepository } from "@/lib/storage/repository";
import { toPublicReport } from "@/lib/storage/types";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let record = null;
  if (/^[A-Za-z0-9_-]{10,32}$/.test(id)) {
    try {
      record = await getRepository().getReportById(id);
    } catch {
      record = null;
    }
  }

  const pub = record ? toPublicReport(record) : null;
  const annual = pub ? formatUsd(pub.report.annualSavingsUsd) : "$0";
  const current = pub ? formatUsd(pub.report.currentMonthlyCostUsd) : "$0";
  const optimized = pub ? formatUsd(pub.report.optimizedMonthlyCostUsd) : "$0";
  const pct = pub ? `${pub.report.savingsPct}%` : "0%";
  const linesCount = pub ? pub.report.lines.length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #090d16 0%, #0f172a 55%, #064e3b 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#059669",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "20px",
              }}
            >
              TT
            </div>
            <span style={{ fontSize: "28px", fontWeight: 700 }}>
              TokenTrim by Meterline
            </span>
          </div>
          <span
            style={{
              fontSize: "20px",
              color: "#34d399",
              border: "1px solid rgba(52, 211, 153, 0.4)",
              padding: "8px 18px",
              borderRadius: "999px",
            }}
          >
            LLM Cost Audit
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <span
            style={{
              fontSize: "24px",
              color: "#94a3b8",
              textTransform: "uppercase",
              letterSpacing: "2px",
            }}
          >
            Annualized Savings Identified
          </span>
          <span
            style={{
              fontSize: "88px",
              fontWeight: 800,
              color: "#34d399",
              lineHeight: 1.05,
            }}
          >
            {annual}/yr ({pct})
          </span>
        </div>

        <div
          style={{
            display: "flex",
            gap: "32px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>
              Current Monthly
            </span>
            <span style={{ fontSize: "34px", fontWeight: 700 }}>{current}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>
              Optimized Monthly
            </span>
            <span
              style={{ fontSize: "34px", fontWeight: 700, color: "#34d399" }}
            >
              {optimized}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>
              Workload Lines
            </span>
            <span style={{ fontSize: "34px", fontWeight: 700 }}>
              {linesCount}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
