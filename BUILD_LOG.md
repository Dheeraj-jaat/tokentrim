# Build Log

## Day 1 — 2026-12-17
**Hours worked:** 7
**Shipped today:** Initialized TokenTrim with Next.js App Router, strict TypeScript, Tailwind CSS, Vitest, ESLint, and GitHub Actions CI. Verified official pricing and tier sources across seven providers, built the deterministic BigInt micro-dollar cost engine, plain-English Zod intake, atomic Redis spend cap, multi-line UI, results page, public `/r/[id]` report, dynamic OG image, Supabase migration with RLS, Resend integration, CSV importer, and embeddable widget.
**Learned:** The hardest part of the product is not arithmetic; it is preventing double-counting when downgrade, routing, caching, batch, and committed discounts interact.
**Stuck on:** Provider pricing and cache rules differ enough that every assumption had to be modelled explicitly instead of hidden behind one generic discount.
**Tomorrow:** Take a short break / review local behavior before creating the public GitHub repository.

## Day 2 — 2026-12-18
**Hours worked:** 0
**Shipped today:** Day off — no code commits today while preparing for repository setup and live demo review.
**Learned:** N/A
**Stuck on:** N/A
**Tomorrow:** Create the public GitHub repository, run the production demo locally, and push `main`.

## Day 3 — 2026-12-19
**Hours worked:** 3
**Shipped today:** Created the public GitHub repository at https://github.com/Dheeraj-jaat/tokentrim, walked through the local production demo, reviewed screenshots, and pushed `main`.
**Learned:** A working local demo still leaves deployment, environment variables, and public-link failure states unproven.
**Stuck on:** Deciding which bonus features were worth keeping without weakening the six MVP requirements.
**Tomorrow:** Verify CI, add the catalogue explorer, and improve test coverage.

## Day 4 — 2026-12-20
**Hours worked:** 4
**Shipped today:** Verified GitHub Actions CI, added the interactive `/catalog` pricing and quality-tier explorer, homepage Open Graph image, one-click sample CSV loader, and expanded automated coverage to 38 tests.
**Learned:** Showing the model catalogue and sources inside the product increases trust because users can inspect the basis for recommendations.
**Stuck on:** Keeping the catalogue understandable without overwhelming first-time visitors.
**Tomorrow:** Deploy to Vercel and test the live system end to end.

## Day 5 — 2026-12-21
**Hours worked:** 5
**Shipped today:** Deployed TokenTrim to https://tokentrim-rho.vercel.app, verified mobile Lighthouse scores of Performance 96, Accessibility 100, and Best Practices 100, investigated Supabase permission and Upstash pipeline errors in runtime logs, and added the public-report error boundary and OG guard.
**Learned:** Production configuration is part of the product; correct code can still fail when grants, tokens, or environment formatting are wrong.
**Stuck on:** Diagnosing why local behaviour differed from deployed behaviour.
**Tomorrow:** Complete customer conversations, retrospective, and final submission checks.

## Day 6 — 2026-12-22
**Hours worked:** 3
**Shipped today:** Completed the customer-conversation write-ups (`CUSTOMER_CONVERSATIONS.md`), retrospective (`RETRO.md`), 6-day build log (`BUILD_LOG.md`), prompt-evolution example (`PROMPTS.md`), and final audit across tests, CI, and live deployment before submission.
**Learned:** Users trust conservative, explainable savings more than the largest possible headline number.
**Stuck on:** Making sure every required Markdown file used the exact filename and format requested.
**Tomorrow:** Submission complete — prepare to walk through the code and trade-offs in Round 2 / interviews.
