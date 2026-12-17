# Product Metrics — TokenTrim by Meterline

Because engineering teams audit their LLM bills only **2–4 times per year** (around pricing drops, traffic spikes, or budget reviews), **Daily Active Users (DAU) is the wrong metric**. TokenTrim is a high-intent diagnostic and lead-generation asset: success means visitors trust the math, share reports internally, and convert high-savings workloads into Meterline pipeline.

## North Star Metric

**Qualified Savings Reports Shared or Converted per Week** *(specifically: unique reports identifying `>= $1,000/month` in verified savings that either result in a booked Meterline call OR generate `>= 1` referral visit via their `/r/[id]` link).*

Why this metric: It combines **real product value** (authentic, non-inflated savings >= $1k/mo), **trust** (the user stood behind the output enough to email it, share `/r/[id]` in Slack, or book a call), and **Meterline business impact** (pipeline creation).

## 3 Input Metrics That Drive It

1. **Calculation Completion Rate (`completed calculations / landing visitors`):** Measures whether plain-English intake, presets, and the multi-line form get cold visitors from HN/X to a finished report in under 90 seconds. Target: `>= 30%`.
2. **Post-Results Action Rate (`email captures + share-link clicks / completed calculations`):** Because email is gated *after* results, this directly measures whether users find the breakdown credible and screenshot-worthy. Target: `>= 20%`.
3. **Viral Share Multiplier (`new calculations started from /r/[id] "Run yours free" CTA / total /r/[id] links created`):** Measures the organic engineering-Slack and X/Twitter growth loop. Target: `>= 0.25`.

## What to Instrument First

Before adding complex cohort dashboards, instrument 4 minimal, privacy-safe server/edge events (zero PII in analytics payloads):
1. `intake_submitted` (with `status: success | fallback_manual | cap_hit`, never the prompt text)
2. `report_calculated` (with `cta_tier: high_savings | standard | low_savings` and `line_count`)
3. `report_shared` (`POST /api/reports` created + copy/tweet clicks)
4. `lead_submitted` (with `lead_type: meterline_call | save_report | price_alert`)

## Threshold That Would Make Me Change Direction

If after **300 completed calculations** across real target users:
- Post-Results Action Rate is **< 8%**, OR
- Zero (`0`) users in the `> $1,000/month` tier click to book a Meterline call,

then the calculator is either producing untrusted numbers or solving an abstract pain. I would immediately pause acquisition and run 5 live screen-share interviews watching engineers audit their actual OpenAI/Anthropic invoices to see where our model assumptions or UX break down.
