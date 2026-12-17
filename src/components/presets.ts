import type { WorkloadLineInput } from "@/lib/engine";

export interface WorkloadPreset {
  id: string;
  name: string;
  summary: string;
  lines: WorkloadLineInput[];
}

export const WORKLOAD_PRESETS: readonly WorkloadPreset[] = [
  {
    id: "saas-support",
    name: "SaaS Support + Ticket Tagger",
    summary: "40k chats on GPT-6.3 Astra + 200k nightly tags on Sonnet 5.5",
    lines: [
      {
        id: "preset-chat",
        label: "Customer Support Bot",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        avgInputTokens: 3_200,
        avgOutputTokens: 450,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixSharePct: 65,
        batchableSharePct: 0,
      },
      {
        id: "preset-tickets",
        label: "Nightly Ticket Tagging",
        provider: "anthropic",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 900,
        avgOutputTokens: 60,
        taskType: "classification",
        qualityRequirement: "cheapest_works",
        repeatedPrefixSharePct: 35,
        batchableSharePct: 100,
      },
    ],
  },
  {
    id: "devtools-copilot",
    name: "Coding Copilot + Docs RAG",
    summary: "120k code gen on Opus 5.5 + 80k RAG queries on Gemini 4 Carbon",
    lines: [
      {
        id: "preset-code",
        label: "PR Review & Code Assistant",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 120_000,
        avgInputTokens: 5_000,
        avgOutputTokens: 800,
        taskType: "code",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixSharePct: 50,
        batchableSharePct: 10,
      },
      {
        id: "preset-rag",
        label: "Internal Docs Q&A",
        provider: "google",
        modelId: "gemini-4-carbon",
        requestsPerMonth: 80_000,
        avgInputTokens: 8_000,
        avgOutputTokens: 400,
        taskType: "rag",
        qualityRequirement: "good_enough",
        repeatedPrefixSharePct: 60,
        batchableSharePct: 0,
      },
    ],
  },
  {
    id: "lean-classifier",
    name: "Already-Lean Classifier",
    summary: "60k short classifications on Llama 3.1 8B (Groq)",
    lines: [
      {
        id: "preset-lean",
        label: "Spam & Intent Classifier",
        provider: "groq",
        modelId: "llama-3.1-8b-instant",
        requestsPerMonth: 60_000,
        avgInputTokens: 500,
        avgOutputTokens: 50,
        taskType: "classification",
        qualityRequirement: "cheapest_works",
        repeatedPrefixSharePct: 0,
        batchableSharePct: 25,
      },
    ],
  },
];
