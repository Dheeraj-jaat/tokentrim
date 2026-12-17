# Architecture — TokenTrim by Meterline

## System Diagram

```mermaid
flowchart TD
    U[Visitor Browser] -->|1. Optional plain-English text| API_I[POST /api/intake]
    API_I -->|2. Slide-window RL + Atomic Lua Reserve| REDIS[(Upstash Redis)]
    API_I -->|3. JSON extraction w/ 8s timeout| LLM[Cheap Intake LLM]
    API_I -->|4. Reconcile actual cost| REDIS
    API_I -->|5. Editable inferred fields / manual fallback| U

    U -->|6. Review & run pure TS engine| ENG[Deterministic Cost Engine\nsrc/lib/engine]
    ENG -->|7. Instant results + chart| U

    U -->|8. Save / Share / Lead CTA| API_R[POST /api/reports]
    API_R -->|9. Server-side recompute + nanoid| DB[(Supabase Postgres + RLS)]
    U -->|10. Post-results email capture| API_L[POST /api/leads]
    API_L -->|11. Dedupe + store lead| DB
    API_L -->|12. Transactional link email| RES[Resend]

    PUB[Public Visitor /r/id] -->|13. Allowlisted projection only| SSR[Next.js /r/id + /r/id/opengraph-image]
    SSR --> DB
```

## Data Flow (Plain-English Input to Final Report)

1. **Optional Plain-English Intake**: Visitor enters <= 1,500 chars. `POST /api/intake` enforces body-size limits, per-IP sliding-window rate limits, and atomically reserves `$0.005` against the UTC daily LLM spend cap in Upstash Redis before calling the model (`AI_ENABLED=false` or cap-hit skips straight to manual mode).
2. **Review Before Math**: Extracted fields are validated via Zod (`src/lib/intake/schema.ts`), placed into `WorkloadForm` with `Inferred` / `Needs input` badges, and persisted locally under `tokentrim:workload:v1`.
3. **Deterministic Cost Engine**: `analyzeWorkload` (`src/lib/engine/calculator.ts`) computes baseline spend, sequential lever reductions, conservative/base/optimistic bands, and top-3 model alternatives using integer `BigInt` micro-dollars.
4. **Results & Post-Results Capture**: Only after results are visible can the user save a shareable `/r/[id]` link (`POST /api/reports`) or request an emailed link / Meterline call / price-drop alert (`POST /api/leads`).
5. **Public Share Loop**: `/r/[id]` fetches from Supabase via server-side service role, strips all lead PII via `toPublicReport()`, and serves a dynamic `next/og` image at `/r/[id]/opengraph-image`.

## Lever Order and Why

Levers execute in a strict, non-overlapping sequence on integer micro-dollars (`c0 -> c1 -> c2 -> c3 -> c4 -> c5`):

1. **Model Downgrade (`c0 -> c1`)**: Replaces overpriced models with the cheapest verified model meeting `qualityRequirement` for `taskType`. Running this first eliminates phantom savings on retired/replaced flagship rates.
2. **Smart Routing (`c1 -> c2`)**: Applies only when `qualityRequirement === "good_enough"` and a strictly cheaper qualifying `small` model exists; splits the documented `easySharePct` per task type while keeping complex requests on `c1`'s primary model. Never claims routing savings unless both models meet the quality requirement.
3. **Prompt Caching (`c2 -> c3`)**: Computed strictly on the post-downgrade/post-routing cohorts (`c2`). Enforces each provider's minimum prefix tokens (1,024 OpenAI/Anthropic/Mistral, 4,096 Gemini 4, 64 DeepSeek), TTL-adjusted hit rates (75% for 5m TTL, 80% for >=30m/auto), and write surcharges—clamping to 0 if writes outweigh reads.
4. **Batch / Off-Peak Pricing (`c3 -> c4`)**: Applied to `batchableSharePct`. Respects stacking rules: Anthropic stacks 50% batch with cached reads; non-stacking providers apply 50% batch only to uncached input/output (and never double-discount cached reads). DeepSeek models its 50% off-peak window.
5. **Meterline Committed Capacity (`c4 -> c5`)**: Flat 20% discount applied last on residual list spend `c4`.

Because each lever's savings equal `cost_before - cost_after` in integer micro-dollars, telescoping guarantees `sum(levers) === baseline - optimized` with zero floating-point drift.

## Why This Stack

- **Next.js App Router + TypeScript strict**: One deployable codebase for UI, server-only API routes, SSR public reports, and dynamic `next/og` images.
- **Pure TypeScript engine (`src/lib/engine`)**: Zero network/DB dependencies makes financial math fast, deterministic, and exhaustively unit-tested.
- **Supabase Postgres + RLS**: Deny-by-default RLS revokes all direct `anon`/`authenticated` table access; public reads go strictly through server allowlisting.
- **Upstash Redis + Resend**: Serverless HTTP-based rate limiting, atomic Lua spend caps, and transactional emails without managing long-lived sockets.

## Abuse Protection & Cap-Hit Behavior

- **Server-side validation & limits**: 1,500-char intake limit, 1,000-char spot-check limit, byte-level body caps (`readJsonBodyWithLimit`), honeypot field (`website`) on leads, and per-IP sliding-window rate limits.
- **Hard Daily LLM Spend Cap**: Default `$2.00/day`, hard-clamped in code at `<= $5.00/day` (`getDailySpendCapMicros`). Before any LLM call, a Redis Lua script atomically checks `current + reserve <= cap` and increments the UTC-day key; afterward `reconcileDailyLlmBudget` adjusts for actual token cost. If Redis is unavailable in production, the endpoint **fails closed** (`503`) and returns `{ ok: false, fallback: "manual" }` so visitors never bypass the cap and the manual calculator keeps working.

## What Changes at 10,000 Reports / Day

1. **Database & Caching**: Add read replicas or edge-cached public report responses (`Cache-Control: s-maxage=3600` keyed by `id` + `prices_version`, since reports are immutable snapshots) and move `price_alert` cron re-evaluation to an asynchronous queue (e.g. Upstash QStash / Inngest) rather than a single cron HTTP timeout.
2. **OG Image Edge Caching**: Cache `/r/[id]/opengraph-image` aggressively at the CDN edge (`immutable` per report ID) so viral X/LinkedIn shares don't re-render `ImageResponse` on every crawler hit.
3. **Intake Throughput**: At 10k reports/day (~30% using AI intake = 3k calls/day at ~$0.0005/call = ~$1.50/day), increase the configured daily cap (or raise provider quota alerts) and batch-enqueue spot checks if enabled, while keeping per-IP sliding windows strict to stop scraping.
