# Go-To-Market Plan — TokenTrim by Meterline

## Exact Target User & Trigger Moment

**Target user:** VP of Engineering, CTO, or Lead AI/Platform Engineer at a **Seed to Series B B2B SaaS company (15–120 employees)** running 1–4 production LLM features (support copilot, document extraction, RAG search, or ticket triage) spending **$2,000–$25,000/month** across OpenAI or Anthropic.

**Trigger moment:** Finance flags a sudden month-over-month spike on the OpenAI/Anthropic invoice—usually right after a usage tier bump, a longer system prompt rollout, or adding a nightly batch job—or right before a board/runway review. They search Google or Hacker News for *"reduce OpenAI API bill"*, *"prompt caching vs batch API savings"*, or *"GPT vs Claude vs Gemini cost calculator"*.

## Where They Spend Time Online

- **Communities & Discords:** Latent Space Discord, MLOps Community Slack, Simon Willison's Datasette/LLM threads, r/LocalLLaMA & r/SaaS, andYC/founder Slack channels.
- **Newsletters & Feeds:** *The Pragmatic Engineer*, *TLDR AI*, *Ben's Bites*, *Latent Space*, and Hacker News (`Show HN`).
- **X Lists:** Production AI engineering builders (Swyx, Simon Willison, Hamel Husain, Jason Liu, Shreya Shankar).

## 30-Day No-Budget Plan to First 100 Users

- **Days 1–5 (Founder-led warm seeding, target 20 users):** Message 25 engineering leads from prior networks, local founder Slacks, and the 3 customer discovery conversations. Offer a 60-second audit of their real stack and ask them to share the `/r/[id]` link in their internal `#eng` Slack.
- **Days 6–12 (Diagnostic content + Show HN, target +40 users):** Publish an evidence-backed teardown post (*"Why 70% of SaaS LLM bills are overpaying by 4x: caching minimums, non-stacking batch rules, and task routing"*) linking directly to TokenTrim on Hacker News, Lobsters, and r/SaaS. Every example uses a live shareable `/r/[id]` report URL.
- **Days 13–22 (Viral `/r/[id]` loop + embeddable widget, target +25 users):** The dynamic OG card shows exact annualized savings (e.g. `"$38,400/yr saved"`). Encourage early users to post their anonymized `/r/[id]` before/after screenshot on X and drop `<script src=".../embed.js">` into AI engineering blog posts.
- **Days 23–30 (Newsletter & Discord distribution, target +15 users):** Pitch *TLDR AI* and *Ben's Bites* as a free, no-login engineering utility with zero marketing fluff, and answer cost threads in MLOps Community Slack with concrete `/r/[id]` comparisons.

## One Meterline-Only Distribution Channel

**Meterline's Gateway Shadow-Audit Webhook:** Existing Meterline gateway users (or free-tier API-key proxy signups) already send anonymized token-count metadata (`model`, `input_tokens`, `output_tokens`, `prefix_hit_rate`) through Meterline. Meterline can auto-generate a monthly **TokenTrim Shadow Audit `/r/[id]`** for every active proxy key and email the engineering lead: *"Last month you spent $4,200 directly; routing + caching via Meterline would have cost $1,650."* No standalone calculator has live traffic telemetry.

## What Good Week-1 Numbers Look Like

- **Unique visitors:** 250–400 (from warm seeding + 1 community post)
- **Completed calculations:** 90–140 (~35% visitor-to-calculation rate)
- **Saved / shared `/r/[id]` links:** 25–40 (~25% of calculations)
- **Qualified Meterline calls booked (savings > $1,000/mo):** 4–7 calls
