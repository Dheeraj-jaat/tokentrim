# Pricing Sources

Catalog version: `2026-12-17.1`

All prices below are per **1,000,000 (1M) tokens** in USD, verified on official provider pricing documentation on **2026-12-17**. Models marked `[RETIRED]` are kept only to detect deprecated API aliases and do not produce savings claims.

## OpenAI
- `gpt-6.3-astra`: input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-17
- `gpt-6.2-sol`: input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-17
- `gpt-6.1-terra`: input $1.00 / output $5.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-17
- `gpt-6-luna`: input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-17
- Prompt caching: write 1.25x base input (30m window) / read $0.40 (`gpt-6.3-astra`), $0.10 (`gpt-6.2-sol`), $0.05 (`gpt-6.1-terra`), $0.01 (`gpt-6-luna`) per 1M tokens (min 1,024-token prefix) — https://openai.com/api/pricing/ — checked 2026-12-17
- Batch API discount: 50% off standard input and output rates within 24h window (does not stack on cached reads) — https://openai.com/api/pricing/ — checked 2026-12-17

## Anthropic
- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-17
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-17
- `claude-haiku-5-5` (<=100k context): input $0.10 / output $0.50 per 1M tokens — https://claude.com/pricing — checked 2026-12-17
- Prompt caching (5m TTL): write 1.25x ($5.00 Opus / $2.50 Sonnet / $0.125 Haiku) / read $0.20 (Opus), $0.10 (Sonnet), $0.01 (Haiku) per 1M tokens (min 1,024-token prefix) — https://claude.com/pricing — checked 2026-12-17
- Batch API discount: 50% off via Message Batches API; stacks multiplicatively with prompt caching — https://claude.com/pricing — checked 2026-12-17

## Google (Gemini)
- `gemini-4-carbon`: input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- `gemini-4-hydrogen`: input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- `gemini-3.1-flash-lite`: input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Context caching (implicit): read $0.20 (`gemini-4-carbon`), $0.075 (`gemini-4-hydrogen`), $0.025 (`gemini-3.1-flash-lite`) per 1M tokens above 4,096-token minimum prefix; 1.25x write fee scheduled for Jan 2027 (currently 1.0x) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch API discount: 50% off standard input and output within 24h window — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

## Mistral AI
- `mistral-large-latest` (Mistral Large 4, global endpoint): input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-17
- `mistral-small-latest` (Mistral Small 4): input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-17
- `ministral-3b-latest` (Ministral 3B): input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-17
- Prompt caching: cached input tokens billed at ~10% of base input on `mistral-large-latest` ($0.07/1M) and `mistral-small-latest` ($0.015/1M); not modeled on `ministral-3b-latest` — https://mistral.ai/pricing — checked 2026-12-17
- Batch API discount: 50% off standard input and output rates — https://mistral.ai/pricing — checked 2026-12-17

## DeepSeek
- `deepseek-v4-pro` (Peak rate modeled conservatively): input $1.32 / output $3.96 per 1M tokens (Off-peak: $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- `deepseek-flash` (DeepSeek-V4.1-Flash, Peak rate): input $0.30 / output $1.20 per 1M tokens (Off-peak: $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- `deepseek-chat` `[RETIRED]`: legacy alias retired in favor of `deepseek-flash` / `deepseek-v4-pro`; excluded from verified savings — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Prompt caching (automatic prefix cache): read $0.044 (`deepseek-v4-pro` peak) / $0.006 (`deepseek-flash` peak) per 1M tokens, 64-token block minimum, zero write fee — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Async / Off-peak discount: DeepSeek has no separate Batch API; waitable 24h traffic scheduled during Off-Peak UTC hours receives a 50% discount — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17

## Groq (Open-Weight Llama)
- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing — checked 2026-12-17
- `llama-4-maverick-17b-128e-instruct`: input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing — checked 2026-12-17
- `llama-4-scout-17b-16e-instruct`: input $0.11 / output $0.34 per 1M tokens — https://groq.com/pricing — checked 2026-12-17
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing — checked 2026-12-17
- Prompt caching: not supported on Groq serverless Llama endpoints — https://groq.com/pricing — checked 2026-12-17
- Batch API discount: 50% off standard input and output via Groq Batch API (24h–7d window) — https://groq.com/pricing — checked 2026-12-17

## Together AI (Open-Weight Llama)
- `meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8`: input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-17
- `meta-llama/Llama-3.3-70B-Instruct`: input $0.88 / output $0.88 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-17
- `meta-llama/Llama-3.1-8B-Instruct-Turbo`: input $0.18 / output $0.18 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-17
- Prompt caching & serverless batch: not modeled for serverless endpoints — https://www.together.ai/pricing — checked 2026-12-17
