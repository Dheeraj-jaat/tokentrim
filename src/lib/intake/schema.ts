import { z } from "zod";
import { MODEL_BY_ID } from "@/data/models";
import {
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "@/lib/validation/workload";

export const MAX_INTAKE_TEXT_LENGTH = 1500;

export const intakeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, "Describe your workload in at least 10 characters.")
    .max(
      MAX_INTAKE_TEXT_LENGTH,
      `Description must be ${MAX_INTAKE_TEXT_LENGTH} characters or fewer.`
    ),
});

export const extractedWorkloadLineSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    provider: z.enum(PROVIDER_IDS),
    modelId: z.string().min(1),
    requestsPerMonth: z
      .number()
      .int()
      .min(1)
      .max(1_000_000_000)
      .nullable(),
    avgInputTokens: z.number().int().min(1).max(1_000_000).nullable(),
    avgOutputTokens: z.number().int().min(1).max(500_000).nullable(),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixSharePct: z.number().min(0).max(100).nullable(),
    batchableSharePct: z.number().min(0).max(100).nullable(),
    inferredFields: z.array(z.string().max(40)).max(12),
    assumptions: z.array(z.string().max(240)).max(6),
    needsUserConfirmation: z.boolean(),
  })
  .superRefine((line, ctx) => {
    const model = MODEL_BY_ID.get(line.modelId);
    if (!model || model.status !== "active") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `Extracted model "${line.modelId}" is not an active model in the verified catalog`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["provider"],
        message: `Model "${line.modelId}" does not match provider "${line.provider}"`,
      });
    }
  });

export const intakeLlmResponseSchema = z.object({
  lines: z.array(extractedWorkloadLineSchema).min(1).max(8),
  notes: z.string().max(300).optional(),
});

export type ExtractedWorkloadLine = z.infer<typeof extractedWorkloadLineSchema>;
export type IntakeLlmResponse = z.infer<typeof intakeLlmResponseSchema>;
