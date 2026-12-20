# TokenTrim by Meterline

**TokenTrim** is a free LLM API cost optimizer built for engineering leads and founders at AI-enabled SaaS startups who want to cut monthly token spend without sacrificing output quality. Visitors describe their workload in plain English (or enter lines manually), get an instant deterministic breakdown across 7 providers and 5 non-overlapping optimization levers, and can share a sanitized public report or book a Meterline committed-capacity review.

- **GitHub Repository:** https://github.com/Dheeraj-jaat/tokentrim (CI green on `main`)
- **Deployed URL:** `TODO(user): Add Vercel deployment URL after deploying`
- **Demo Video:** `TODO(user): Add Loom/YouTube demo video URL`

## Screenshots

*(Captured from the local production build; re-capture from your live Vercel URL before final submission if needed.)*

1. **Plain-English Intake & Multi-Line Workload Builder:** `docs/screenshots/01-builder.png`
2. **Results Card, Meterline High-Savings CTA & Lever Chart:** `docs/screenshots/02-results.png`
3. **Sanitized Public Report (`/r/[id]`) & Dynamic OG Card:** `docs/screenshots/03-public-report.png` and `docs/screenshots/04-og-card.png`

## Quick Start

### 1. Install & Run Locally

```bash
git clone <your-repo-url>
cd tokentrim
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. With `ALLOW_LOCAL_DEV_FALLBACK=true` in `.env.local`, reports save to `.local-data/store.json` and the manual builder + presets work even without external API keys.

### 2. Verify Quality Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

### 3. Environment Variables

See [`.env.example`](.env.example) for the complete list:
- `NEXT_PUBLIC_APP_URL`: Canonical base URL (used for report email links and OG metadata)
- `AI_ENABLED`: `"true"` or `"false"` (deterministic manual form works either way)
- `OPENAI_API_KEY` / `GEMINI_API_KEY` (server-side only): Powers optional plain-English intake and live spot-check
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`: Sliding-window IP rate limit + atomic daily LLM spend cap
- `LLM_DAILY_SPEND_CAP_USD`: Daily cap (default `2.00`, hard-clamped `<= 5.00`)
- `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`: Postgres storage (`supabase/migrations/001_init.sql`)
- `RESEND_API_KEY` & `RESEND_FROM_EMAIL`: Transactional report emails
- `CRON_SECRET`: Protects `/api/cron/price-alerts`

### 4. Deploy to Vercel

1. Run `supabase/migrations/001_init.sql` in your Supabase project's SQL Editor.
2. Create an Upstash Redis database and a Resend sender domain.
3. Import the repository into Vercel, add all environment variables above (leaving `ALLOW_LOCAL_DEV_FALLBACK` unset in production), and deploy.

### 5. Bonus Embeddable Widget

Bloggers can embed a compact calculator anywhere using:

```html
<script src="https://YOUR_DOMAIN/embed.js" async></script>
```

## Decisions (5 Key Trade-offs)

1. **Integer `BigInt` micro-dollars over floating-point USD**: Calculating token costs in micro-dollars (`$1 = 1,000,000`) and computing each lever sequentially via `costBefore - costAfter` guarantees `sum(levers) === baseline - optimized` with zero rounding drift. Trade-off: slightly more verbose math helpers in `src/lib/engine/money.ts`, completely invisible to users.
2. **Sequential non-overlapping levers (`downgrade -> routing -> caching -> batch -> committed`)**: Evaluating caching and batch on the *replacement* model (not the original flagship) avoids inflated savings claims. Trade-off: users on an expensive model may see a smaller "caching" bar if downgrade already absorbed 90% of the cost, which we explain directly in the UI.
3. **LLM strictly quarantined to intake extraction**: Using a cheap model (`gpt-6-luna` / `gemini-3.1-flash-lite`) only to populate editable fields—and leaving pricing, tiers, and recommendations in pure TypeScript—eliminates hallucinated numbers and ensures `AI_ENABLED=false` works cleanly. Trade-off: users must confirm `null` or inferred token estimates before calculation.
4. **Atomic Redis Lua reservation + fail-closed spend cap**: Reserving `$0.005` per intake request before calling the LLM and reconciling afterward prevents concurrent requests from racing past the `$2/day` (max `$5/day`) cap. Trade-off: if Upstash Redis goes down in production, AI intake pauses and falls back to the manual form instead of risking unbudgeted spend.
5. **Hand-rolled SVG/CSS bar chart + accessible table over heavy charting libraries**: Avoiding a large third-party chart bundle keeps client JS tiny for mobile Lighthouse scores while offering a one-click accessible data table. Trade-off: less visual variety than multi-series charting suites, easily extensible later.
