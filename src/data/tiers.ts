export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_works";

/**
 * Capability grade of a model on a specific task type:
 * - "frontier" (rank 3): satisfies all 3 quality requirements
 * - "good_enough" (rank 2): satisfies "good_enough" and "cheapest_works"
 * - "adequate" (rank 1): satisfies "cheapest_works" only
 * - "unsuitable" (rank 0): not recommended for this task
 */
export type CapabilityGrade = "frontier" | "good_enough" | "adequate" | "unsuitable";

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Support Bot",
  classification: "Classification / Extraction",
  summarisation: "Summarisation",
  code: "Code Generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_works: "Cheapest that works",
};

export const GRADE_RANK: Record<CapabilityGrade, number> = {
  unsuitable: 0,
  adequate: 1,
  good_enough: 2,
  frontier: 3,
};

export const REQUIRED_RANK: Record<QualityRequirement, number> = {
  cheapest_works: 1,
  good_enough: 2,
  must_stay_frontier: 3,
};

/**
 * Documented share of requests per task type eligible for routing to a smaller
 * qualifying model under Meterline's routing gateway when qualityRequirement is
 * "good_enough" (for "must_stay_frontier", easy routing to smaller non-frontier
 * models is disabled; for "cheapest_works", 100% already downgrades to the
 * cheapest adequate model).
 */
export const ROUTING_POLICY_BY_TASK: Record<
  TaskType,
  { easySharePct: number; rationale: string }
> = {
  chat: {
    easySharePct: 35,
    rationale:
      "~35% of support/assistant turns are greetings, clarifications, or FAQ lookups solvable by a small fast model.",
  },
  classification: {
    easySharePct: 50,
    rationale:
      "~50% of classification/extraction payloads match unambiguous schema patterns without mid-tier reasoning.",
  },
  summarisation: {
    easySharePct: 30,
    rationale:
      "~30% of documents are short single-topic inputs that compress cleanly on a fast small model.",
  },
  code: {
    easySharePct: 20,
    rationale:
      "~20% of code traffic is boilerplate, docstrings, or syntax checks; multi-file generation stays on mid/frontier.",
  },
  rag: {
    easySharePct: 35,
    rationale:
      "~35% of RAG queries have direct single-chunk answers where a fast small model extracts accurately.",
  },
  agentic: {
    easySharePct: 15,
    rationale:
      "Only ~15% of agentic turns are simple tool-output formatting; planning and tool choice stay on stronger models.",
  },
};

export const MODEL_TASK_TIERS: Record<string, Record<TaskType, CapabilityGrade>> = {
  // OpenAI
  "gpt-6.3-astra": {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    code: "frontier",
    rag: "frontier",
    agentic: "frontier",
  },
  "gpt-6.2-sol": {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    code: "good_enough",
    rag: "frontier",
    agentic: "good_enough",
  },
  "gpt-6.1-terra": {
    chat: "good_enough",
    classification: "frontier",
    summarisation: "good_enough",
    code: "good_enough",
    rag: "good_enough",
    agentic: "good_enough",
  },
  "gpt-6-luna": {
    chat: "good_enough",
    classification: "good_enough",
    summarisation: "good_enough",
    code: "adequate",
    rag: "good_enough",
    agentic: "adequate",
  },

  // Anthropic
  "claude-opus-5-5": {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    code: "frontier",
    rag: "frontier",
    agentic: "frontier",
  },
  "claude-sonnet-5-5": {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    code: "frontier",
    rag: "frontier",
    agentic: "good_enough",
  },
  "claude-haiku-5-5": {
    chat: "good_enough",
    classification: "good_enough",
    summarisation: "good_enough",
    code: "adequate",
    rag: "good_enough",
    agentic: "adequate",
  },

  // Google Gemini
  "gemini-4-carbon": {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    code: "frontier",
    rag: "frontier",
    agentic: "frontier",
  },
  "gemini-4-hydrogen": {
    chat: "good_enough",
    classification: "frontier",
    summarisation: "frontier",
    code: "good_enough",
    rag: "frontier",
    agentic: "good_enough",
  },
  "gemini-3.1-flash-lite": {
    chat: "good_enough",
    classification: "good_enough",
    summarisation: "good_enough",
    code: "adequate",
    rag: "good_enough",
    agentic: "adequate",
  },

  // Mistral
  "mistral-large-latest": {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    code: "good_enough",
    rag: "frontier",
    agentic: "good_enough",
  },
  "mistral-small-latest": {
    chat: "good_enough",
    classification: "good_enough",
    summarisation: "good_enough",
    code: "adequate",
    rag: "good_enough",
    agentic: "adequate",
  },
  "ministral-3b-latest": {
    chat: "adequate",
    classification: "good_enough",
    summarisation: "adequate",
    code: "unsuitable",
    rag: "adequate",
    agentic: "unsuitable",
  },

  // DeepSeek
  "deepseek-v4-pro": {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    code: "frontier",
    rag: "frontier",
    agentic: "frontier",
  },
  "deepseek-flash": {
    chat: "good_enough",
    classification: "good_enough",
    summarisation: "good_enough",
    code: "good_enough",
    rag: "good_enough",
    agentic: "adequate",
  },
  "deepseek-chat": {
    chat: "adequate",
    classification: "adequate",
    summarisation: "adequate",
    code: "adequate",
    rag: "adequate",
    agentic: "unsuitable",
  },

  // Groq (Llama)
  "llama-3.3-70b-versatile": {
    chat: "good_enough",
    classification: "frontier",
    summarisation: "good_enough",
    code: "good_enough",
    rag: "good_enough",
    agentic: "adequate",
  },
  "llama-4-maverick-17b-128e-instruct": {
    chat: "good_enough",
    classification: "frontier",
    summarisation: "good_enough",
    code: "good_enough",
    rag: "good_enough",
    agentic: "good_enough",
  },
  "llama-4-scout-17b-16e-instruct": {
    chat: "good_enough",
    classification: "good_enough",
    summarisation: "good_enough",
    code: "adequate",
    rag: "good_enough",
    agentic: "adequate",
  },
  "llama-3.1-8b-instant": {
    chat: "adequate",
    classification: "good_enough",
    summarisation: "adequate",
    code: "unsuitable",
    rag: "adequate",
    agentic: "unsuitable",
  },

  // Together AI (Llama)
  "meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8": {
    chat: "good_enough",
    classification: "frontier",
    summarisation: "good_enough",
    code: "good_enough",
    rag: "good_enough",
    agentic: "good_enough",
  },
  "meta-llama/Llama-3.3-70B-Instruct": {
    chat: "good_enough",
    classification: "frontier",
    summarisation: "good_enough",
    code: "good_enough",
    rag: "good_enough",
    agentic: "adequate",
  },
  "meta-llama/Llama-3.1-8B-Instruct-Turbo": {
    chat: "adequate",
    classification: "good_enough",
    summarisation: "adequate",
    code: "unsuitable",
    rag: "adequate",
    agentic: "unsuitable",
  },
};

export function meetsQualityRequirement(
  modelId: string,
  taskType: TaskType,
  requirement: QualityRequirement
): boolean {
  const taskMap = MODEL_TASK_TIERS[modelId];
  if (!taskMap) return false;
  const grade = taskMap[taskType];
  return GRADE_RANK[grade] >= REQUIRED_RANK[requirement];
}

export function getCapabilityGrade(
  modelId: string,
  taskType: TaskType
): CapabilityGrade {
  return MODEL_TASK_TIERS[modelId]?.[taskType] ?? "unsuitable";
}
