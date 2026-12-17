# Unit Economics — TokenTrim by Meterline

## Customer Value & Margin Assumptions

Meterline sells committed-use LLM API capacity at a flat **20% discount off public list prices** plus a smart routing gateway. Assume Meterline buys wholesale/committed provider capacity (or blends routed small-model inference + enterprise volume commitments) at an effective **35% discount off public list**—leaving a **15% gross margin on list spend** (or **18.75% gross margin on Meterline's billed revenue**).

- **Target customer profile (qualified lead from >$1,000/mo savings tier):** Pre-optimization spend of **$8,000/month** (`$96,000/year`).
- **Post-optimization Meterline billed spend:** After ~50% average optimization (downgrade + routing + caching + 20% committed discount), customer bills **$4,000/month** (`$48,000/year` ACV) through Meterline.
- **Gross profit per customer:** `18.75% × $48,000 = $9,000/year` (`$750/month` gross profit).
- **Assumed average customer lifespan (net of logo churn):** `24 months` (with modest token volume expansion offsetting churn).
- **Customer LTV:** `$750/mo × 24 months = $18,000` gross profit LTV.

## CAC by GTM Channel

1. **Organic / Show HN / Newsletter (`$0` media spend):**
   - Engineering + founder time to write teardowns & answer threads (~10 hrs/mo valued at `$100/hr` = `$1,000/mo` blended effort).
   - Yields ~80 calculations -> 4 calls -> 1 closed customer/month => **Blended CAC ≈ $1,000**.
2. **Warm Founder Network / Slack Seeding:**
   - ~4 hrs/mo (`$400`) -> 2 calls -> 1 customer => **CAC ≈ $400**.
3. **Meterline Shadow-Audit Loop (existing proxy users):**
   - Automated email trigger from gateway telemetry => **Marginal CAC < $100**.
4. **Blended Year-1 CAC (including founder sales time for 15-min calls):**
   - If 1 call takes 30 min total (`$50`) and 4 calls close 1 customer (`4 × $50 + $800 content/infra = $1,000`), **Blended CAC ≈ $1,000** (`LTV:CAC = 18:1`, **CAC payback < 2 months**).

## Required Funnel Conversion Rates

For a typical month of **500 completed TokenTrim reports**:
- **Report -> Email / Call CTA (`>$1,000/mo` tier):** Suppose 25% of reports (`125`) qualify for `>$1,000/mo` savings, and **12%** of qualified reports book a call = **15 calls booked**.
- **Call booked -> Paying Meterline customer:** **25%** close rate = **3.75 new customers/month**.
- **Monthly unit math:** `3.75 customers × $4,000/mo ACV = $15,000 new MRR/month` (`$2,812/mo` new gross profit) against `< $4,000` total GTM + LLM intake cost (`<$5/day = $150/mo` hard-capped!). Even at **half** those conversion rates (`6%` report-to-call, `15%` close), 500 reports still generate `~$4,500` new MRR on `< $150/mo` infra cost—cash-flow positive from Month 1.

## Path to $1M ARR in 18 Months

- **Target:** `$1,000,000 ARR` = `$83,333 MRR`.
- **At `$4,000/mo` average Meterline spend per customer:** requires **~21 active paying customers** (or ~35 customers if average spend is `$2,400/mo`).
- **Required funnel over 18 months (assuming 21 net customers + 3 churned = 24 gross wins):**
  - At `20%` call-to-close -> **120 qualified calls booked** (~7 calls/month).
  - At `10%` qualified-report-to-call -> **1,200 qualified (`>$1,000/mo` savings) reports**.
  - At `25%` of all reports qualifying -> **4,800 total TokenTrim reports** over 18 months (~**270 reports/month**, or ~9/day).
- **What must be true:** (1) The `/r/[id]` share loop drives `>= 0.25` viral k-factor inside engineering Slack channels and X, (2) recommendations hold up in real customer spot-checks so trust stays high, and (3) onboarding onto Meterline's proxy requires only a base-URL + API-key swap.
