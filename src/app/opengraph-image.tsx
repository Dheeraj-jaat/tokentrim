import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function HomeOpenGraphImage() {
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
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background: "#059669",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: "22px",
            }}
          >
            TT
          </div>
          <span style={{ fontSize: "30px", fontWeight: 700 }}>
            TokenTrim by Meterline
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.1,
              color: "#ffffff",
            }}
          >
            Cut your LLM API bill without guessing quality.
          </span>
          <span style={{ fontSize: "28px", color: "#34d399" }}>
            7 Providers • Deterministic Math • No Login Required
          </span>
        </div>

        <div
          style={{
            display: "flex",
            gap: "28px",
            fontSize: "20px",
            color: "#94a3b8",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "24px",
          }}
        >
          <span>Model Downgrades</span>
          <span>•</span>
          <span>Smart Routing</span>
          <span>•</span>
          <span>Prompt Caching</span>
          <span>•</span>
          <span>Batch / Off-Peak</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
