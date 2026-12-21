# Launch Post & X Thread (`LAUNCH_POST.md`)

## Short Blog Post: Why Most SaaS Teams Overpay 4x on LLM APIs (And How to Audit Yours in 60 Seconds)

Most engineering teams pick a flagship model at launch, hardcode it into production, and never look at their token breakdown again. Six months later, 60% of their bill is going toward simple ticket classification, repetitive system prompts that aren't cached, and overnight batch jobs paying real-time synchronous rates.

Even worse, most online "LLM cost calculators" lie by addition: they add a 90% caching discount *on top* of a 50% batch discount *on top* of a model downgrade—claiming 140% savings on tokens you're no longer sending.

That's why we built **TokenTrim** (for Meterline): a free, no-login LLM workload optimizer across 7 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI).

### How it works
1. **Describe your stack in plain English** (or pick a preset / upload a console CSV). An LLM only extracts structured fields and flags guesses—zero AI touches the math.
2. **Sequential, non-overlapping math**: We evaluate Model Downgrade -> Smart Routing -> Prompt Caching (enforcing real provider minimums like Gemini's 4,096-token floor and Anthropic's 5m TTL) -> Batch/Off-Peak -> Meterline's flat 20% committed capacity. Every lever sums to the exact dollar saved.
3. **Honest edge cases**: If your stack is already lean (`<$50/mo`), TokenTrim tells you so instead of inventing fake savings.

Try it free (no email required to see results): https://tokentrim-rho.vercel.app

---

## X (Twitter) Thread

**1/** Most startups pick a frontier LLM at launch and never revisit it. Result: they pay $8–$40/1M tokens to classify support tickets and re-send the same 3,000-token system prompt 50k times a month.

We built **TokenTrim**—a free 60-second LLM cost audit across 7 providers. No login needed. 🧵

**2/** Why another calculator? Because almost every calculator double-counts savings.

If you downgrade from an $8/1M model to a $0.15/1M model, prompt caching saves 90% of $0.15—NOT 90% of $8. And OpenAI/Google batch discounts don't stack on already-cached prefix reads (unlike Anthropic).

**3/** TokenTrim runs 5 levers in strict order using integer micro-dollars:
1. Model Downgrade (gated by your quality requirement per task)
2. Smart Routing (easy slice -> fast small model)
3. Prompt Caching (real min-token floors & write penalties)
4. Batch / Off-Peak
5. Committed capacity (-20%)

**4/** If you're already running a lean 8B/flash setup (<$50/mo left to save), TokenTrim says so honestly instead of inflating numbers.

If you're leaving >$1,000/mo on the table, you get a shareable `/r/[id]` breakdown (with email & company stripped) to drop in your `#eng` Slack.

**5/** Try it on your real stack in 60s (plain-English intake or OpenAI/Anthropic CSV import): https://tokentrim-rho.vercel.app
