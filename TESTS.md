# Automated Tests (`TESTS.md`)

Run the full test suite, type-checker, linter, and production build with:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Test Inventory (38 Tests Across 7 Suites)

| File | Tests | What It Covers |
| :--- | :---: | :--- |
| [calculator.test.ts](src/lib/engine/__tests__/calculator.test.ts) | 15 | Hand-computed baseline micro-dollar math; BigInt float safety; `"must_stay_frontier"` quality enforcement; `allowCrossProvider=false` constraint; prompt caching (with vs. without cache support and minimum token thresholds); batch stacking vs. non-stacking; **double-count proof** (`sum(levers) === baseline - optimized` and caching on replaced flagship = 0); `< $50/mo` honest no-savings state; `> $1,000/mo` high-savings CTA trigger; multi-line reconciliation; retired/unknown model handling; top-3 deterministic options; routing candidate quality invariant; exhaustive property-style invariant across all active models, tasks, and qualities. |
| [intake.test.ts](src/lib/intake/__tests__/intake.test.ts) | 6 | Valid LLM extraction accepted; malformed JSON rejected; negative/out-of-range numbers rejected; unknown model IDs and invalid enums rejected; prompt-injection input bounded and ignored; 1-retry repair flow plus clean manual fallback when `AI_ENABLED=false` or daily spend cap is hit. |
| [security.test.ts](src/lib/security/__tests__/security.test.ts) | 6 | Hard `$5.00/day` cap clamp regardless of env var; concurrent atomic reservations cannot exceed cap; fail-closed behavior when spend limiter throws; post-call budget reconciliation; `toPublicReport` strips email/company/IP PII; lead capture consent validation. |
| [csvImport.test.ts](src/lib/import/__tests__/csvImport.test.ts) | 3 | OpenAI console CSV aggregation; Anthropic usage CSV parsing + unmatched model reporting; strict 2 MB payload size rejection. |
| [OptimizerApp.test.tsx](src/components/__tests__/OptimizerApp.test.tsx) | 5 | Graceful recovery from corrupt `localStorage` draft; persistence across unmount/remount; accessible field-level validation (`aria-invalid`); high-savings (`>$1,000/mo`) Meterline CTA + post-results lead form; honest low-savings (`<$50/mo`) price-drop alert state. |
| [CatalogPage.test.tsx](src/components/__tests__/CatalogPage.test.tsx) | 1 | Renders the `/catalog` pricing & quality tier explorer across all 7 providers and capability matrix. |
| [api-smoke.test.ts](tests/api-smoke.test.ts) | 2 | End-to-end `POST /api/reports` -> `POST /api/leads` (with dedupe) -> `GET /api/reports/[id]` confirming zero PII leakage; malformed ID `400` and `POST /api/intake` `AI_ENABLED=false` manual fallback. |
