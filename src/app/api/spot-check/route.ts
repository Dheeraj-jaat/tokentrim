import { NextResponse } from "next/server";
import { z } from "zod";
import { MODEL_BY_ID } from "@/data/models";
import { readJsonBodyWithLimit } from "@/lib/security/bodySize";
import { getClientIp } from "@/lib/security/ip";
import { checkRateLimit } from "@/lib/security/rateLimit";
import {
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
} from "@/lib/security/spendCap";

const spotCheckSchema = z.object({
  prompt: z.string().trim().min(5).max(1000),
  currentModelId: z.string().min(1).max(80),
  recommendedModelId: z.string().min(1).max(80),
});

const SPOT_CHECK_RESERVE_MICROS = 10_000; // $0.01 conservative cap per side-by-side test

async function callSingleModel(
  modelId: string,
  prompt: string
): Promise<{ ok: true; text: string; costMicros: number } | { ok: false; reason: string }> {
  const spec = MODEL_BY_ID.get(modelId);
  if (!spec) return { ok: false, reason: "Unknown model" };

  if (spec.provider === "openai" && process.env.OPENAI_API_KEY?.trim()) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
      },
      body: JSON.stringify({
        model: spec.id,
        max_tokens: 250,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, reason: `Provider HTTP ${res.status}` };
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const inTok = json.usage?.prompt_tokens ?? 200;
    const outTok = json.usage?.completion_tokens ?? 150;
    const costMicros = Math.ceil(
      inTok * spec.inputPriceUsdPer1M + outTok * spec.outputPriceUsdPer1M
    );
    return {
      ok: true,
      text: json.choices?.[0]?.message?.content ?? "",
      costMicros,
    };
  }

  if (spec.provider === "google" && process.env.GEMINI_API_KEY?.trim()) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(spec.id)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY.trim())}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 250 },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, reason: `Provider HTTP ${res.status}` };
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const inTok = json.usageMetadata?.promptTokenCount ?? 200;
    const outTok = json.usageMetadata?.candidatesTokenCount ?? 150;
    const costMicros = Math.ceil(
      inTok * spec.inputPriceUsdPer1M + outTok * spec.outputPriceUsdPer1M
    );
    return {
      ok: true,
      text: json.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
      costMicros,
    };
  }

  return {
    ok: false,
    reason: `No live API key configured for ${spec.providerLabel} on this server.`,
  };
}

export async function POST(req: Request) {
  if (process.env.AI_ENABLED === "false") {
    return NextResponse.json(
      { ok: false, message: "Live spot-check is disabled when AI_ENABLED=false." },
      { status: 200 }
    );
  }

  const body = await readJsonBodyWithLimit(req, 4 * 1024);
  if (!body.ok) {
    return NextResponse.json(
      { ok: false, message: body.message },
      { status: body.status }
    );
  }

  const parsed = spotCheckSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid prompt." },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit("spotcheck", ip, {
    failClosedOnUnavailable: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: "Spot-check rate limit reached. Try again later.",
      },
      { status: rl.reason === "rate_limited" ? 429 : 503 }
    );
  }

  const reservation = await reserveDailyLlmBudget(SPOT_CHECK_RESERVE_MICROS);
  if (!reservation.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: "Daily AI budget reached. Live spot-check is paused until tomorrow UTC.",
      },
      { status: 200 }
    );
  }

  let actualCost = 0;
  try {
    const [currentRes, recRes] = await Promise.all([
      callSingleModel(parsed.data.currentModelId, parsed.data.prompt),
      callSingleModel(parsed.data.recommendedModelId, parsed.data.prompt),
    ]);
    if (currentRes.ok) actualCost += currentRes.costMicros;
    if (recRes.ok) actualCost += recRes.costMicros;

    return NextResponse.json({
      ok: true,
      current: currentRes,
      recommended: recRes,
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Live spot-check timed out or failed." },
      { status: 200 }
    );
  } finally {
    await reconcileDailyLlmBudget(
      reservation.dayKey,
      reservation.reservedMicros,
      actualCost
    );
  }
}
