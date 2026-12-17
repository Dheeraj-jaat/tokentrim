# Landing Copy — TokenTrim by Meterline

## Hero Headline Options (10 words or fewer)

1. **Cut your LLM API bill without guessing quality.** *(8 words — active default)*
2. **Stop paying frontier prices for easy LLM requests.** *(8 words)*
3. **Audit your LLM spend in 60 seconds flat.** *(8 words)*

## Subheadline Options (25 words or fewer)

1. *Audit your OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Groq, and Together workloads in 60 seconds. See safe downgrades, routing, caching, and batch savings—before entering an email.* *(26 words — trimmed in app UI to 24: "Audit your OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Groq, and Together workloads in 60 seconds. See safe downgrades, routing, caching, and batch savings.")*
2. *Find out which prompts can safely downgrade, cache, or batch across 7 providers—with transparent math and zero login walls.* *(20 words)*
3. *Describe your AI stack in plain English and get an instant, source-backed cost breakdown before sharing your email.* *(19 words)*

## Primary CTA Copy

- **Hero / Builder Primary CTA:** `Calculate Savings`
- **Public Report Growth-Loop CTA:** `Run yours free`
- **High-Savings (> $1,000/mo) Post-Results CTA:** `Book 15-min review` / `Book Meterline call & email report`
- **Low-Savings (< $50/mo) Post-Results CTA:** `Tell me when prices drop`

## Social Proof Block (**MOCKED — for layout preview only; replace with real quotes after customer interviews**)

> **[MOCKED]** *"We were sending 180k support classifications a month to a flagship model with zero caching. TokenTrim showed us how to cut that line by 88% in two minutes."* — **Alex R., VP Engineering at a Series A SaaS (MOCKED PLACEHOLDER)**
>
> **[MOCKED]** *"Finally a calculator that refuses to double-count prompt caching on top of a model downgrade."* — **Priya K., Founding Engineer (MOCKED PLACEHOLDER)**

## Frequently Asked Questions (5 Questions)

### 1. Is my data stored?
Your workload draft is stored locally in your browser (`localStorage`) so refreshing doesn't lose your edits. Nothing is saved to our database unless you click **"Create shareable link"** or enter your email after viewing results. Even then, public `/r/[id]` URLs strip your email, company name, and role—showing only anonymized model volumes and savings.

### 2. How accurate is this?
Every model price comes from official provider rate cards listed in `PRICING_SOURCES.md` and is computed with deterministic integer micro-dollar math—never an LLM guess. Real-world savings depend on your actual cache hit rate, prompt prefix structure, and latency tolerance, which is why we show a conservative-to-optimistic range alongside our exact base assumptions.

### 3. Does this send my prompts or proprietary data to third-party LLMs?
Only if you use the optional plain-English intake box or the optional live spot-check. The manual workload builder and CSV usage importer run 100% deterministically without sending any workload details to an LLM.

### 4. Why don't caching and batch percentages simply add together?
Because optimization levers interact. If you downgrade a line from an `$8/1M` flagship to a `$0.15/1M` mid-tier model, caching applies to the new `$0.15` input rate—not the old `$8` rate. Also, providers like OpenAI and Google don't stack batch discounts on already-cached prefix tokens, whereas Anthropic does. TokenTrim models each provider's actual rules.

### 5. What does Meterline actually sell?
TokenTrim is completely free. If your audit shows more than `$1,000/month` in savings, Meterline offers a routing gateway plus flat 20% off list prices via committed-use capacity so you can capture those savings with a single API base-URL swap.
