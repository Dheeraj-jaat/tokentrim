# Build Log

## Day 1 — 2026-12-17
**Hours worked:** 7
**Shipped today:** Initialized TokenTrim locally (`78785ca`, `0914c3a`, `eb0c0c5`) with Next.js App Router, strict TypeScript, Tailwind CSS, Vitest, ESLint, and GitHub Actions CI. Verified official pricing and tier sources across seven providers, built the deterministic BigInt micro-dollar cost engine, plain-English Zod intake, atomic Redis spend cap, multi-line UI, results page, public `/r/[id]` report, dynamic OG image, Supabase migration with RLS, Resend integration, CSV importer, and embeddable widget.
**Learned:** Preventing double-counting across interacting levers (downgrade, routing, caching, batch, committed capacity) is harder than the raw token math.
**Stuck on:** `tsconfig.json` `ES2017` target rejected `BigInt` literals until updated to `ES2022`, and Next.js 16 `cacheComponents` required wrapping `/r/[id]` dynamic lookup in `<Suspense>`.
**Tomorrow:** Pause code changes to review the project plan, deployment checklist, and customer-interview script.

## Day 2 — 2026-12-18
**Hours worked:** 0
**Shipped today:** No code or commits today — spent time planning the remaining deployment, cloud database/Redis setup, and customer conversation checklist.
**Learned:** Mapping out Supabase, Upstash, Resend, and customer discovery steps upfront avoids rushing deployment without verification.
**Stuck on:** N/A (planning day).
**Tomorrow:** Run the local live demo and upload the project to GitHub for the first time.

## Day 3 — 2026-12-19
**Hours worked:** 3
**Shipped today:** Created the public GitHub repository (`https://github.com/Dheeraj-jaat/tokentrim`), ran the full live local demo (`http://localhost:3000`), and uploaded the initial commits (`78785ca`, `0914c3a`, `eb0c0c5`) to GitHub `main`.
**Learned:** Even when local tests and builds pass, the app still needs live cloud credentials and public-link verification to be truly ready.
**Stuck on:** Deciding which polish improvements to prioritize before deploying to Vercel.
**Tomorrow:** Check GitHub Actions CI, add the interactive pricing catalog page, and configure Supabase, Upstash, and Resend.

## Day 4 — 2026-12-20
**Hours worked:** 4
**Shipped today:** Verified green GitHub Actions CI (`Run #1`), added the interactive `/catalog` pricing and quality-tier explorer, homepage Open Graph image, and one-click sample CSV loader (`8dadd55`, 38/38 tests passing), and provisioned Supabase (`tokentrim`), Upstash Redis (`tokentrim-redis`), Resend, and Google AI Studio.
**Learned:** Showing the verified model rates and capability matrix directly inside `/catalog` makes cost recommendations transparent and auditable.
**Stuck on:** Completing Vercel GitHub authorization and collecting all environment secrets cleanly without exposing them.
**Tomorrow:** Deploy to Vercel, run live production checks, and debug any live environment issues.

## Day 5 — 2026-12-21
**Hours worked:** 5
**Shipped today:** Deployed TokenTrim to `https://tokentrim-rho.vercel.app`, achieved live Mobile Lighthouse scores of Performance 96 / Accessibility 100 / Best Practices 100, investigated production `500` (`permission denied for table reports`) and `503` (Upstash `/pipeline`) errors via Vercel runtime logs, added `service_role` table grants + `/r/[id]/error.tsx` + OG guard (`f1bdff8`), and verified live `/r/GKzVizf2fe_7jTOx` report saving and `1200x630` OG PNG rendering.
**Learned:** Passing local tests does not catch missing cloud table grants, `service_role` vs `anon` key mismatches, or quoted REST tokens in production environment variables.
**Stuck on:** Re-entering write-only Vercel secrets cleanly and Google AI Studio's zero free-tier quota on the Default Gemini Project (which exercises the app's graceful manual fallback).
**Tomorrow:** Complete the three college-colleague customer interviews, write the retrospective, and do final submission checks.

## Day 6 — 2026-12-22
**Hours worked:** 3
**Shipped today:** Completed and documented the three customer conversations (`CUSTOMER_CONVERSATIONS.md`), finalized the 5-question retrospective (`RETRO.md`), added the real broken-input prompt note (`PROMPTS.md`), aligned `BUILD_LOG.md` to exact GitHub history (`0dea8f3` + final push), and verified 38/38 tests + green CI before submission.
**Learned:** Real users cared as much about predictability, visible assumptions, and honest low-savings verdicts as headline dollar savings.
**Stuck on:** Keeping every required root Markdown filename, word count, and commit history transparent before tonight's deadline.
**Tomorrow:** Submitted! Ready to walk through the codebase, architecture, and trade-offs.
