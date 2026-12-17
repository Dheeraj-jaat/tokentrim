import { z } from "zod";

export const LEAD_TYPES = [
  "save_report",
  "price_alert",
  "meterline_call",
] as const;

export const SPEND_BANDS = [
  "under_500",
  "500_2500",
  "2500_10000",
  "10000_50000",
  "over_50000",
] as const;

export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_500: "Under $500/mo",
  "500_2500": "$500 – $2,500/mo",
  "2500_10000": "$2,500 – $10,000/mo",
  "10000_50000": "$10,000 – $50,000/mo",
  over_50000: "$50,000+/mo",
};

export const createLeadSchema = z.object({
  reportId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{10,32}$/, "Invalid report identifier"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid work or personal email")
    .max(200),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.string().trim().max(80).optional().or(z.literal("")),
  spendBand: z.enum(SPEND_BANDS).optional(),
  leadType: z.enum(LEAD_TYPES).default("save_report"),
  consent: z.literal(true, {
    error: "Please confirm consent to save and email your report.",
  }),
  /** Honeypot field — must remain empty for legitimate humans */
  website: z.string().max(200).optional().default(""),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
