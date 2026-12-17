import {
  intakeLlmResponseSchema,
  type IntakeLlmResponse,
} from "./schema";
import { buildIntakeUserMessage, INTAKE_SYSTEM_PROMPT } from "./prompt";
import {
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
  type SpendCapStore,
} from "@/lib/security/spendCap";

export interface LlmCallOutput {
  rawText: string;
  inputTokens: number;
  outputTokens: number;
  costMicros: number;
}

export interface LlmClient {
  completeJson(params: {
    systemPrompt: string;
    userPrompt: string;
    timeoutMs: number;
  }): Promise<LlmCallOutput>;
}

export type IntakeFallbackReason =
  | "ai_disabled"
  | "daily_cap_reached"
  | "spend_limiter_unavailable"
  | "rate_limited"
  | "provider_unconfigured"
  | "timeout"
  | "invalid_output";

export type IntakeResult =
  | {
      ok: true;
      data: IntakeLlmResponse;
      repaired: boolean;
    }
  | {
      ok: false;
      fallback: "manual";
      reason: IntakeFallbackReason;
      message: string;
    };

// Conservative reservation per intake call (covers initial call + up to 1 repair retry): $0.005
export const CONSERVATIVE_INTAKE_RESERVE_MICROS = 5_000;
const INTAKE_TIMEOUT_MS = 8_000;

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export function validateExtractedIntakeJson(rawText: string): {
  success: true;
  data: IntakeLlmResponse;
} | {
  success: false;
  errorSummary: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripMarkdownFences(rawText));
  } catch {
    return { success: false, errorSummary: "Response was not valid JSON." };
  }

  const checked = intakeLlmResponseSchema.safeParse(parsed);
  if (!checked.success) {
    const firstIssue = checked.error.issues[0];
    return {
      success: false,
      errorSummary: firstIssue
        ? `${firstIssue.path.join(".") || "root"}: ${firstIssue.message}`
        : "Schema validation failed.",
    };
  }

  return { success: true, data: checked.data };
}

export function createConfiguredLlmClient(): LlmClient | null {
  const preferred = process.env.INTAKE_PROVIDER?.toLowerCase();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if ((preferred === "openai" || !preferred) && openaiKey) {
    const model = process.env.OPENAI_INTAKE_MODEL?.trim() || "gpt-6-luna";
    return {
      async completeJson({ systemPrompt, userPrompt, timeoutMs }) {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0,
            max_tokens: 1200,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) {
          throw new Error(`OpenAI HTTP ${res.status}`);
        }
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        const rawText = json.choices?.[0]?.message?.content ?? "";
        const inTok = json.usage?.prompt_tokens ?? 1200;
        const outTok = json.usage?.completion_tokens ?? 400;
        // Conservative estimate at $0.50/1M in, $2.00/1M out in micro-dollars
        const costMicros = Math.ceil((inTok * 0.5 + outTok * 2.0) / 1);
        return { rawText, inputTokens: inTok, outputTokens: outTok, costMicros };
      },
    };
  }

  if ((preferred === "gemini" || !openaiKey) && geminiKey) {
    const model =
      process.env.GEMINI_INTAKE_MODEL?.trim() || "gemini-3.1-flash-lite";
    return {
      async completeJson({ systemPrompt, userPrompt, timeoutMs }) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: 1200,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) {
          throw new Error(`Gemini HTTP ${res.status}`);
        }
        const json = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
          usageMetadata?: {
            promptTokenCount?: number;
            candidatesTokenCount?: number;
          };
        };
        const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const inTok = json.usageMetadata?.promptTokenCount ?? 1200;
        const outTok = json.usageMetadata?.candidatesTokenCount ?? 400;
        const costMicros = Math.ceil(inTok * 0.25 + outTok * 1.5);
        return { rawText, inputTokens: inTok, outputTokens: outTok, costMicros };
      },
    };
  }

  return null;
}

export async function runPlainEnglishIntake(
  text: string,
  deps: {
    llmClient?: LlmClient | null;
    spendStore?: SpendCapStore;
    aiEnabled?: boolean;
  } = {}
): Promise<IntakeResult> {
  const aiEnabled = deps.aiEnabled ?? process.env.AI_ENABLED !== "false";
  if (!aiEnabled) {
    return {
      ok: false,
      fallback: "manual",
      reason: "ai_disabled",
      message:
        "AI intake is disabled. Please enter your workload lines in the manual form below.",
    };
  }

  const client =
    deps.llmClient !== undefined ? deps.llmClient : createConfiguredLlmClient();
  if (!client) {
    return {
      ok: false,
      fallback: "manual",
      reason: "provider_unconfigured",
      message:
        "AI intake is not configured on this server yet. Use the manual workload builder below.",
    };
  }

  const reservation = await reserveDailyLlmBudget(
    CONSERVATIVE_INTAKE_RESERVE_MICROS,
    deps.spendStore
  );
  if (!reservation.allowed) {
    const isCap = reservation.reason === "daily_cap_reached";
    return {
      ok: false,
      fallback: "manual",
      reason: isCap ? "daily_cap_reached" : "spend_limiter_unavailable",
      message: isCap
        ? "AI intake is paused for today because the daily spend cap was reached. Please use the manual form below."
        : "AI intake is temporarily unavailable (spend limiter offline). Please use the manual form below.",
    };
  }

  let totalActualMicros = 0;
  try {
    const userPrompt = buildIntakeUserMessage(text);
    const first = await client.completeJson({
      systemPrompt: INTAKE_SYSTEM_PROMPT,
      userPrompt,
      timeoutMs: INTAKE_TIMEOUT_MS,
    });
    totalActualMicros += first.costMicros;

    const firstCheck = validateExtractedIntakeJson(first.rawText);
    if (firstCheck.success) {
      return { ok: true, data: firstCheck.data, repaired: false };
    }

    // One repair attempt at most
    const repairPrompt = `${userPrompt}\n\nYour previous JSON failed validation with: ${firstCheck.errorSummary}\nReturn ONLY corrected valid JSON matching the schema.`;
    const second = await client.completeJson({
      systemPrompt: INTAKE_SYSTEM_PROMPT,
      userPrompt: repairPrompt,
      timeoutMs: INTAKE_TIMEOUT_MS,
    });
    totalActualMicros += second.costMicros;

    const secondCheck = validateExtractedIntakeJson(second.rawText);
    if (secondCheck.success) {
      return { ok: true, data: secondCheck.data, repaired: true };
    }

    return {
      ok: false,
      fallback: "manual",
      reason: "invalid_output",
      message:
        "Could not cleanly structure that description. Please enter or adjust your workload in the manual form below.",
    };
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      fallback: "manual",
      reason: isTimeout ? "timeout" : "invalid_output",
      message: isTimeout
        ? "AI intake timed out. Please use the manual workload builder below."
        : "AI intake encountered an error. Please use the manual workload builder below.",
    };
  } finally {
    await reconcileDailyLlmBudget(
      reservation.dayKey,
      reservation.reservedMicros,
      totalActualMicros,
      deps.spendStore
    );
  }
}
