export const PRICING_CATALOG_VERSION = "2026-12-17.1";

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq"
  | "together";

export type ModelSizeTier = "flagship" | "mid" | "small";

export type ModelLifecycleStatus = "active" | "retired";

export interface PromptCacheSpec {
  supported: boolean;
  /** Discounted USD price per 1M cached input tokens, or null if unsupported. */
  readPriceUsdPer1M: number | null;
  /** Multiplier on base input price for cache writes/misses (e.g. 1.25 for 5m/30m write, 1.0 for automatic). */
  writeMultiplier: number;
  /** Minimum prefix length in tokens before caching activates. */
  minPrefixTokens: number | null;
  /** Cache retention window in minutes (null when automatic/provider-managed). */
  ttlMinutes: number | null;
  mode: "automatic" | "explicit" | "none";
  notes: string;
}

export interface BatchSpec {
  supported: boolean;
  /** Percentage discount (0-100) on eligible tokens. */
  discountPct: number;
  /** Whether batch discount compounds with cached input tokens (true on Anthropic). */
  stacksWithCache: boolean;
  mode: "batch_api" | "off_peak_window" | "none";
  notes: string;
}

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  providerLabel: string;
  displayName: string;
  sizeTier: ModelSizeTier;
  status: ModelLifecycleStatus;
  replacedBy?: string;
  /** List price in USD per 1M input tokens (short-context standard tier). */
  inputPriceUsdPer1M: number;
  /** List price in USD per 1M output tokens. */
  outputPriceUsdPer1M: number;
  /** True only when verified directly against an official pricing source. */
  verifiedPrice: boolean;
  cache: PromptCacheSpec;
  batch: BatchSpec;
  contextWindow: number;
  tradeoffSummary: string;
  sourceUrl: string;
  checkedOn: string;
}

export const PROVIDER_META: Record<
  ProviderId,
  { label: string; pricingUrl: string; badge: string }
> = {
  openai: {
    label: "OpenAI",
    pricingUrl: "https://openai.com/api/pricing/",
    badge: "Proprietary",
  },
  anthropic: {
    label: "Anthropic",
    pricingUrl: "https://claude.com/pricing",
    badge: "Proprietary",
  },
  google: {
    label: "Google (Gemini)",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    badge: "Proprietary",
  },
  mistral: {
    label: "Mistral AI",
    pricingUrl: "https://mistral.ai/pricing",
    badge: "Proprietary / Open-Weight",
  },
  deepseek: {
    label: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    badge: "Open-Weight API",
  },
  groq: {
    label: "Groq (Llama)",
    pricingUrl: "https://groq.com/pricing",
    badge: "Open-Weight Hosted",
  },
  together: {
    label: "Together AI (Llama)",
    pricingUrl: "https://www.together.ai/pricing",
    badge: "Open-Weight Hosted",
  },
};

export const MODELS: readonly ModelSpec[] = [
  // ===================== OPENAI =====================
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    providerLabel: "OpenAI",
    displayName: "GPT-6.3 Astra",
    sizeTier: "flagship",
    status: "active",
    inputPriceUsdPer1M: 8.0,
    outputPriceUsdPer1M: 40.0,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.4,
      writeMultiplier: 1.25,
      minPrefixTokens: 1024,
      ttlMinutes: 30,
      mode: "automatic",
      notes: "95% read discount on >=1,024-token prefix; 30m cache write billed at 1.25x input.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off standard input and output within 24h Batch API window.",
    },
    contextWindow: 1_000_000,
    tradeoffSummary: "Top OpenAI frontier reasoning & coding; expensive output ($40/1M).",
    sourceUrl: "https://openai.com/api/pricing/",
    checkedOn: "2026-12-17",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    providerLabel: "OpenAI",
    displayName: "GPT-6.2 Sol",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 2.0,
    outputPriceUsdPer1M: 10.0,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.1,
      writeMultiplier: 1.25,
      minPrefixTokens: 1024,
      ttlMinutes: 30,
      mode: "automatic",
      notes: "95% read discount on >=1,024-token prefix; 1.25x write on cache miss/refresh.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off standard rates via 24h Batch API.",
    },
    contextWindow: 1_000_000,
    tradeoffSummary: "Strong general-purpose OpenAI tier at 4x lower cost than Astra.",
    sourceUrl: "https://openai.com/api/pricing/",
    checkedOn: "2026-12-17",
  },
  {
    id: "gpt-6.1-terra",
    provider: "openai",
    providerLabel: "OpenAI",
    displayName: "GPT-6.1 Terra",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 1.0,
    outputPriceUsdPer1M: 5.0,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.05,
      writeMultiplier: 1.25,
      minPrefixTokens: 1024,
      ttlMinutes: 30,
      mode: "automatic",
      notes: "95% read discount on >=1,024-token prefix; 1.25x write on miss.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off standard rates via 24h Batch API.",
    },
    contextWindow: 400_000,
    tradeoffSummary: "Balanced workhorse for RAG, summarisation, and structured outputs.",
    sourceUrl: "https://openai.com/api/pricing/",
    checkedOn: "2026-12-17",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    providerLabel: "OpenAI",
    displayName: "GPT-6 Luna",
    sizeTier: "small",
    status: "active",
    inputPriceUsdPer1M: 0.1,
    outputPriceUsdPer1M: 0.5,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.01,
      writeMultiplier: 1.25,
      minPrefixTokens: 1024,
      ttlMinutes: 30,
      mode: "automatic",
      notes: "90% read discount on >=1,024-token prefix; 1.25x write on miss.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off standard rates via 24h Batch API.",
    },
    contextWindow: 400_000,
    tradeoffSummary: "Ultra-cheap, low-latency OpenAI model for classification & easy turns.",
    sourceUrl: "https://openai.com/api/pricing/",
    checkedOn: "2026-12-17",
  },

  // ===================== ANTHROPIC =====================
  {
    id: "claude-opus-5-5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    displayName: "Claude Opus 5.5",
    sizeTier: "flagship",
    status: "active",
    inputPriceUsdPer1M: 4.0,
    outputPriceUsdPer1M: 20.0,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.2,
      writeMultiplier: 1.25,
      minPrefixTokens: 1024,
      ttlMinutes: 5,
      mode: "explicit",
      notes: "5m TTL cache write at 1.25x ($5.00/1M); reads at 0.05x ($0.20/1M).",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: true,
      mode: "batch_api",
      notes: "50% off via Message Batches API; stacks with prompt caching.",
    },
    contextWindow: 200_000,
    tradeoffSummary: "Top-ranked coding & deep agentic accuracy; 5m cache TTL requires steady traffic.",
    sourceUrl: "https://claude.com/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    displayName: "Claude Sonnet 5.5",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 2.0,
    outputPriceUsdPer1M: 10.0,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.1,
      writeMultiplier: 1.25,
      minPrefixTokens: 1024,
      ttlMinutes: 5,
      mode: "explicit",
      notes: "5m TTL cache write at 1.25x ($2.50/1M); reads at 0.05x ($0.10/1M).",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: true,
      mode: "batch_api",
      notes: "50% off via Message Batches API; stacks with prompt caching.",
    },
    contextWindow: 200_000,
    tradeoffSummary: "Strong code & RAG quality at half Opus 5.5 cost.",
    sourceUrl: "https://claude.com/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    displayName: "Claude Haiku 5.5",
    sizeTier: "small",
    status: "active",
    inputPriceUsdPer1M: 0.1,
    outputPriceUsdPer1M: 0.5,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.01,
      writeMultiplier: 1.25,
      minPrefixTokens: 1024,
      ttlMinutes: 5,
      mode: "explicit",
      notes: "Up to 100k context: write 1.25x ($0.125/1M), read 0.10x ($0.01/1M).",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: true,
      mode: "batch_api",
      notes: "50% off via Message Batches API; stacks with prompt caching.",
    },
    contextWindow: 200_000,
    tradeoffSummary: "Fast, low-cost Anthropic model for classification, routing, and short chat.",
    sourceUrl: "https://claude.com/pricing",
    checkedOn: "2026-12-17",
  },

  // ===================== GOOGLE GEMINI =====================
  {
    id: "gemini-4-carbon",
    provider: "google",
    providerLabel: "Google (Gemini)",
    displayName: "Gemini 4 Carbon",
    sizeTier: "flagship",
    status: "active",
    inputPriceUsdPer1M: 4.0,
    outputPriceUsdPer1M: 20.0,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.2,
      writeMultiplier: 1.0,
      minPrefixTokens: 4096,
      ttlMinutes: 60,
      mode: "automatic",
      notes: "Implicit caching (95% read discount) above 4,096 tokens; 1.25x write surcharge scheduled Jan 2027.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Gemini Batch API within 24h turnaround.",
    },
    contextWindow: 1_048_576,
    tradeoffSummary: "1M unified context frontier reasoning; higher 4,096-token cache threshold.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    providerLabel: "Google (Gemini)",
    displayName: "Gemini 4 Hydrogen",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 1.5,
    outputPriceUsdPer1M: 7.5,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.075,
      writeMultiplier: 1.0,
      minPrefixTokens: 4096,
      ttlMinutes: 60,
      mode: "automatic",
      notes: "Implicit caching (95% read discount) above 4,096 tokens.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Gemini Batch API.",
    },
    contextWindow: 1_048_576,
    tradeoffSummary: "Fast 1M-context mid-tier workhorse for orchestration, RAG, and coding.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "gemini-3.1-flash-lite",
    provider: "google",
    providerLabel: "Google (Gemini)",
    displayName: "Gemini 3.1 Flash-Lite",
    sizeTier: "small",
    status: "active",
    inputPriceUsdPer1M: 0.25,
    outputPriceUsdPer1M: 1.5,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.025,
      writeMultiplier: 1.0,
      minPrefixTokens: 4096,
      ttlMinutes: 60,
      mode: "automatic",
      notes: "90% read discount on cached prefixes >=4,096 tokens.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Gemini Batch API.",
    },
    contextWindow: 1_048_576,
    tradeoffSummary: "1M-context budget Gemini model; higher output price than Luna/Haiku 5.5.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: "2026-12-17",
  },

  // ===================== MISTRAL =====================
  {
    id: "mistral-large-latest",
    provider: "mistral",
    providerLabel: "Mistral AI",
    displayName: "Mistral Large 4",
    sizeTier: "flagship",
    status: "active",
    inputPriceUsdPer1M: 0.7,
    outputPriceUsdPer1M: 2.1,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.07,
      writeMultiplier: 1.0,
      minPrefixTokens: 1024,
      ttlMinutes: 30,
      mode: "automatic",
      notes: "Cached input tokens billed at ~10% of standard input rate.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Mistral Batch API (global endpoint rate shown).",
    },
    contextWindow: 256_000,
    tradeoffSummary: "Very aggressive flagship pricing ($0.70/$2.10); slightly behind Opus/Astra on deep agentic evals.",
    sourceUrl: "https://mistral.ai/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "mistral-small-latest",
    provider: "mistral",
    providerLabel: "Mistral AI",
    displayName: "Mistral Small 4",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 0.15,
    outputPriceUsdPer1M: 0.6,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.015,
      writeMultiplier: 1.0,
      minPrefixTokens: 1024,
      ttlMinutes: 30,
      mode: "automatic",
      notes: "Cached input tokens billed at ~10% of standard input rate.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Mistral Batch API.",
    },
    contextWindow: 128_000,
    tradeoffSummary: "Hybrid instruction/reasoning mid-tier value; EU data residency options available.",
    sourceUrl: "https://mistral.ai/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "ministral-3b-latest",
    provider: "mistral",
    providerLabel: "Mistral AI",
    displayName: "Ministral 3B",
    sizeTier: "small",
    status: "active",
    inputPriceUsdPer1M: 0.1,
    outputPriceUsdPer1M: 0.1,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "Edge-compact model; prompt caching discount not modeled on base rate.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Mistral Batch API ($0.05/$0.05).",
    },
    contextWindow: 128_000,
    tradeoffSummary: "Symmetric $0.10/1M input & output; great for extraction & edge routing.",
    sourceUrl: "https://mistral.ai/pricing",
    checkedOn: "2026-12-17",
  },

  // ===================== DEEPSEEK =====================
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    displayName: "DeepSeek-V4 Pro",
    sizeTier: "flagship",
    status: "active",
    inputPriceUsdPer1M: 1.32,
    outputPriceUsdPer1M: 3.96,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.044,
      writeMultiplier: 1.0,
      minPrefixTokens: 64,
      ttlMinutes: null,
      mode: "automatic",
      notes: "Automatic prefix cache hit at $0.044/1M peak ($0.022 off-peak) with no write surcharge.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "off_peak_window",
      notes: "No separate Batch API; scheduling waitable jobs in DeepSeek Off-Peak hours yields 50% off.",
    },
    contextWindow: 1_000_000,
    tradeoffSummary: "Peak-rate listed ($1.32/$3.96); high reasoning/coding value, China-hosted API.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    displayName: "DeepSeek-V4.1 Flash",
    sizeTier: "small",
    status: "active",
    inputPriceUsdPer1M: 0.3,
    outputPriceUsdPer1M: 1.2,
    verifiedPrice: true,
    cache: {
      supported: true,
      readPriceUsdPer1M: 0.006,
      writeMultiplier: 1.0,
      minPrefixTokens: 64,
      ttlMinutes: null,
      mode: "automatic",
      notes: "Automatic prefix cache hit at $0.006/1M peak ($0.003 off-peak).",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "off_peak_window",
      notes: "50% off when waitable workloads run during DeepSeek Off-Peak hours.",
    },
    contextWindow: 1_000_000,
    tradeoffSummary: "1M context with ultra-cheap cache hits ($0.006/1M peak); peak rates modeled conservatively.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "deepseek-chat",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    displayName: "DeepSeek Chat (Legacy Alias)",
    sizeTier: "mid",
    status: "retired",
    replacedBy: "deepseek-flash",
    inputPriceUsdPer1M: 0.3,
    outputPriceUsdPer1M: 1.2,
    verifiedPrice: false,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "Legacy alias retired in favor of deepseek-flash / deepseek-v4-pro.",
    },
    batch: {
      supported: false,
      discountPct: 0,
      stacksWithCache: false,
      mode: "none",
      notes: "Retired model ID; migrate to deepseek-flash.",
    },
    contextWindow: 128_000,
    tradeoffSummary: "Retired alias — migrate to deepseek-flash or deepseek-v4-pro.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedOn: "2026-12-17",
  },

  // ===================== GROQ (OPEN-WEIGHT LLAMA) =====================
  {
    id: "llama-3.3-70b-versatile",
    provider: "groq",
    providerLabel: "Groq (Llama)",
    displayName: "Llama 3.3 70B Versatile (Groq)",
    sizeTier: "flagship",
    status: "active",
    inputPriceUsdPer1M: 0.59,
    outputPriceUsdPer1M: 0.79,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "No prompt caching discount on Groq serverless Llama endpoints.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Groq Batch API (24h–7d async window).",
    },
    contextWindow: 131_072,
    tradeoffSummary: "Ultra-fast LPU throughput for 70B open-weight Llama; no prompt caching.",
    sourceUrl: "https://groq.com/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "llama-4-maverick-17b-128e-instruct",
    provider: "groq",
    providerLabel: "Groq (Llama)",
    displayName: "Llama 4 Maverick 17B-128E (Groq)",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 0.2,
    outputPriceUsdPer1M: 0.6,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "Prompt caching not available on Groq Llama 4 endpoints.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Groq Batch API.",
    },
    contextWindow: 131_072,
    tradeoffSummary: "High-speed MoE open-weight Llama 4 on Groq; great mid-tier price/speed.",
    sourceUrl: "https://groq.com/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "llama-4-scout-17b-16e-instruct",
    provider: "groq",
    providerLabel: "Groq (Llama)",
    displayName: "Llama 4 Scout 17B-16E (Groq)",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 0.11,
    outputPriceUsdPer1M: 0.34,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "Prompt caching not available on Groq Llama 4 endpoints.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Groq Batch API.",
    },
    contextWindow: 131_072,
    tradeoffSummary: "Fast 16-expert MoE for RAG, extraction, and high-volume chat.",
    sourceUrl: "https://groq.com/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "llama-3.1-8b-instant",
    provider: "groq",
    providerLabel: "Groq (Llama)",
    displayName: "Llama 3.1 8B Instant (Groq)",
    sizeTier: "small",
    status: "active",
    inputPriceUsdPer1M: 0.05,
    outputPriceUsdPer1M: 0.08,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "No prompt caching on Groq 8B Instant.",
    },
    batch: {
      supported: true,
      discountPct: 50,
      stacksWithCache: false,
      mode: "batch_api",
      notes: "50% off via Groq Batch API ($0.025/$0.04).",
    },
    contextWindow: 131_072,
    tradeoffSummary: "Lowest-cost classification/routing model on Groq; weaker on complex reasoning.",
    sourceUrl: "https://groq.com/pricing",
    checkedOn: "2026-12-17",
  },

  // ===================== TOGETHER AI (OPEN-WEIGHT LLAMA) =====================
  {
    id: "meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8",
    provider: "together",
    providerLabel: "Together AI (Llama)",
    displayName: "Llama 4 Maverick FP8 (Together)",
    sizeTier: "flagship",
    status: "active",
    inputPriceUsdPer1M: 0.27,
    outputPriceUsdPer1M: 0.85,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "No prompt caching modeled for Together serverless endpoints.",
    },
    batch: {
      supported: false,
      discountPct: 0,
      stacksWithCache: false,
      mode: "none",
      notes: "Serverless batch pricing not modeled; dedicated endpoints use reserved pricing.",
    },
    contextWindow: 131_072,
    tradeoffSummary: "Open-weight Llama 4 Maverick serverless hosting on Together AI.",
    sourceUrl: "https://www.together.ai/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "meta-llama/Llama-3.3-70B-Instruct",
    provider: "together",
    providerLabel: "Together AI (Llama)",
    displayName: "Llama 3.3 70B Instruct (Together)",
    sizeTier: "mid",
    status: "active",
    inputPriceUsdPer1M: 0.88,
    outputPriceUsdPer1M: 0.88,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "No prompt caching modeled for Together serverless endpoints.",
    },
    batch: {
      supported: false,
      discountPct: 0,
      stacksWithCache: false,
      mode: "none",
      notes: "No serverless batch discount modeled.",
    },
    contextWindow: 131_072,
    tradeoffSummary: "Symmetric $0.88/1M open-weight 70B hosting on Together AI.",
    sourceUrl: "https://www.together.ai/pricing",
    checkedOn: "2026-12-17",
  },
  {
    id: "meta-llama/Llama-3.1-8B-Instruct-Turbo",
    provider: "together",
    providerLabel: "Together AI (Llama)",
    displayName: "Llama 3.1 8B Turbo (Together)",
    sizeTier: "small",
    status: "active",
    inputPriceUsdPer1M: 0.18,
    outputPriceUsdPer1M: 0.18,
    verifiedPrice: true,
    cache: {
      supported: false,
      readPriceUsdPer1M: null,
      writeMultiplier: 1.0,
      minPrefixTokens: null,
      ttlMinutes: null,
      mode: "none",
      notes: "No prompt caching modeled for Together serverless endpoints.",
    },
    batch: {
      supported: false,
      discountPct: 0,
      stacksWithCache: false,
      mode: "none",
      notes: "No serverless batch discount modeled.",
    },
    contextWindow: 131_072,
    tradeoffSummary: "Fast open-weight 8B Turbo on Together AI; Groq 8B Instant is cheaper.",
    sourceUrl: "https://www.together.ai/pricing",
    checkedOn: "2026-12-17",
  },
];

export const MODEL_BY_ID: ReadonlyMap<string, ModelSpec> = new Map(
  MODELS.map((m) => [m.id, m])
);

export function getActiveModels(): ModelSpec[] {
  return MODELS.filter((m) => m.status === "active");
}

export function getModelsByProvider(): Record<ProviderId, ModelSpec[]> {
  const grouped: Record<ProviderId, ModelSpec[]> = {
    openai: [],
    anthropic: [],
    google: [],
    mistral: [],
    deepseek: [],
    groq: [],
    together: [],
  };
  for (const model of MODELS) {
    grouped[model.provider].push(model);
  }
  return grouped;
}
