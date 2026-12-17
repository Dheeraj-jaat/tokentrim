import { z } from "zod";
import { MODEL_BY_ID, type ProviderId } from "@/data/models";
import type { QualityRequirement, TaskType } from "@/data/tiers";

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
  "together",
] as const satisfies readonly ProviderId[];

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const satisfies readonly TaskType[];

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_works",
] as const satisfies readonly QualityRequirement[];

export const workloadLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    label: z.string().trim().min(1, "Give this workload line a short label").max(80),
    provider: z.enum(PROVIDER_IDS),
    modelId: z.string().min(1, "Select a model"),
    requestsPerMonth: z
      .number({ error: "Enter requests per month" })
      .int("Must be a whole number")
      .min(1, "Must be at least 1 request/month")
      .max(1_000_000_000, "Max 1B requests/month"),
    avgInputTokens: z
      .number({ error: "Enter average input tokens" })
      .int("Must be a whole number")
      .min(1, "Must be at least 1 token")
      .max(1_000_000, "Max 1,000,000 input tokens"),
    avgOutputTokens: z
      .number({ error: "Enter average output tokens" })
      .int("Must be a whole number")
      .min(1, "Must be at least 1 token")
      .max(500_000, "Max 500,000 output tokens"),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixSharePct: z
      .number()
      .min(0, "Must be 0–100%")
      .max(100, "Must be 0–100%"),
    batchableSharePct: z
      .number()
      .min(0, "Must be 0–100%")
      .max(100, "Must be 0–100%"),
  })
  .superRefine((val, ctx) => {
    const model = MODEL_BY_ID.get(val.modelId);
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: "Unknown model selected",
      });
      return;
    }
    if (model.provider !== val.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: "Selected model does not belong to the chosen provider",
      });
    }
    if (model.status === "retired") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `${model.displayName} is retired${model.replacedBy ? `; select ${model.replacedBy}` : ""}`,
      });
    }
  });

export const workloadOptionsSchema = z.object({
  allowCrossProvider: z.boolean().default(true),
  includeCommittedDiscount: z.boolean().default(true),
});

export const workloadInputSchema = z.object({
  lines: z
    .array(workloadLineSchema)
    .min(1, "Add at least one workload line")
    .max(12, "Maximum 12 workload lines per report"),
  options: workloadOptionsSchema.optional(),
});

export type ValidatedWorkloadInput = z.infer<typeof workloadInputSchema>;
