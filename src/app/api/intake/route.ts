import { NextResponse } from "next/server";
import { intakeRequestSchema } from "@/lib/intake/schema";
import { runPlainEnglishIntake } from "@/lib/intake/service";
import { readJsonBodyWithLimit } from "@/lib/security/bodySize";
import { getClientIp } from "@/lib/security/ip";
import { checkRateLimit } from "@/lib/security/rateLimit";

const MAX_INTAKE_BODY_BYTES = 8 * 1024;

export async function POST(req: Request) {
  const parsedBody = await readJsonBodyWithLimit(req, MAX_INTAKE_BODY_BYTES);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { ok: false, fallback: "manual", message: parsedBody.message },
      { status: parsedBody.status }
    );
  }

  const input = intakeRequestSchema.safeParse(parsedBody.data);
  if (!input.success) {
    return NextResponse.json(
      {
        ok: false,
        fallback: "manual",
        reason: "validation_error",
        message: input.error.issues[0]?.message ?? "Invalid workload description.",
      },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit("intake", ip, {
    failClosedOnUnavailable: true,
  });

  if (!rl.allowed) {
    const isRate = rl.reason === "rate_limited";
    return NextResponse.json(
      {
        ok: false,
        fallback: "manual",
        reason: isRate ? "rate_limited" : "spend_limiter_unavailable",
        message: isRate
          ? "Too many AI intake requests from your IP. Please wait a few minutes or use the manual form."
          : "AI intake is temporarily unavailable. Please use the manual form below.",
      },
      { status: isRate ? 429 : 503 }
    );
  }

  const result = await runPlainEnglishIntake(input.data.text);
  if (!result.ok) {
    const status =
      result.reason === "daily_cap_reached" || result.reason === "ai_disabled"
        ? 200
        : result.reason === "spend_limiter_unavailable"
          ? 503
          : 200;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result, { status: 200 });
}
