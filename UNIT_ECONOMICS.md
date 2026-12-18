# Unit Economics & Path to $1M ARR: Meterline

## 1. Business Model & Pricing Mechanics

Meterline sells **discounted committed-use LLM API capacity plus a smart routing gateway** to teams spending `$3k-$50k/mo` on LLM APIs:
1. **Supply Side (Modeled):** Meterline pools aggregate demand across customers and purchases wholesale committed-use capacity / volume tiers across providers at an average **30% discount** off public list prices.
2. **Customer Pricing:** Meterline passes a flat **20% committed-capacity discount** to customers on their **post-optimization** (right-sized, cached, batched) monthly LLM spend.
3. **Meterline Gross Spread:** Meterline retains the **10% spread** (`30% wholesale discount - 20% customer discount`) on committed-capacity volume, plus a **$199/mo platform fee** for SLA routing, SSO, and usage guardrails.

---

## 2. Per-Customer Unit Economics (Modeled Mid-Market ICP)

Assume a converted Meterline customer matches our Seed-Series B ICP:
- **Pre-audit list LLM spend:** `$10,000/mo`
- **Post-optimization spend (after Stage 1-4 model downgrade, routing, caching, batching):** `$5,000/mo` (50% technical optimization)
- **Customer bill with Meterline 20% discount (Stage 5):** `$4,000/mo` (`$1,000/mo` committed-capacity savings on top of `$5,000/mo` engineering savings)

### Monthly Revenue & Gross Margin per Customer
- **Committed Capacity Spread (10% of `$5,000` pre-discount spend):** `$500/mo`
- **Gateway & Guardrails Platform Fee:** `$199/mo`
- **Total Revenue per Customer (ARPA):** **`$699/mo` (`$8,388/yr`)**
- **Direct COGS per Customer (routing proxy infra, telemetry, Neon/compute):** `~$69/mo` (~10% of ARPA)
- **Gross Profit per Customer:** **`$630/mo`** (**90.1% Gross Margin** on Meterline net revenue)

### Customer Acquisition Cost (CAC)
Because **Meterline Audit** is free with no login required:
- **Audit Infra Cost per 1,000 Visitors:** `~$1.50` (deterministic TS math costs `$0`; AI intake and spot-check are capped at `<= $4.50/day`, Neon + Vercel amortized)
- **Modeled Funnel Conversion Assumptions:**
  - `1,000` cold visitors -> `250` completed audits (25%) -> `40` saved reports / emails (16% of audits) -> `8` high-savings (`>= $1,000/mo`) call requests (20% of emails) -> **`2` closed-won Meterline customers** (25% call-to-close)
- **Blended Sales + Content + Tooling Effort per Won Customer (CAC):**
  - Founder/AE time for 4 discovery calls + onboarding per 1 closed deal (`~6 hrs @ $100/hr` = `$600`) + `$150` amortized content/infra = **`$750 CAC`**

### LTV, Payback & LTV:CAC
- **Monthly Logo Churn Assumption:** `3.5%/mo` (~34.8% annualized gross churn; conservative for B2B dev infra) -> **Average Customer Lifetime:** `1 / 0.035 = 28.6 months`
- **Net Dollar Retention note:** AI token volume tends to grow as teams add features, partially offsetting churn, but we model flat ARPA to stay conservative.
- **LTV:** `$630 gross profit/mo x 28.6 months` = **`$18,018`**
- **LTV : CAC Ratio:** `$18,018 / $750` = **`24.0 : 1`** (even if CAC triples to `$2,250` with paid acquisition later, LTV:CAC stays **`8.0 : 1`**, above the `3:1` B2B SaaS benchmark).
- **CAC Payback Period:** `$750 / $630` = **`1.19 months` (~36 days)**

---

## 3. Bottom-Up Path to $1,000,000 ARR

- **Target ARR:** `$1,000,000/yr` = **`$83,333 MRR`**
- **At Blended ARPA of `$699/mo` (`$8,388/yr`):**
  - `1,000,000 / 8,388` = **`120 active paying customers`** (`120 x $8,388 = $1,006,560`)
- **Required Top-of-Funnel Volume over 12 Months (accounting for 3.5%/mo churn):**
  - To end Month 12 at `120` net active customers with 3.5% monthly churn, Meterline needs **~150 total closed-won deals** across 12 months (~12.5 new customers/month).
  - At our modeled funnel rate (`2` customers per `1,000` visitors, or `1` customer per `125` completed audits):
    - `12.5 customers/mo x 125 audits/customer` = **`1,563 completed audits/month`** (~52 audits/day)
    - `1,563 / 0.25` = **`~6,250 monthly visitors`** from Show HN, engineering blog `<script>` embeds, `/r/[slug]` Slack shares, and price-change alert re-engagement.

| Milestone | Active Customers | Monthly Audits Needed | MRR | ARR |
| :--- | :---: | :---: | :---: | :---: |
| **Month 1 (Launch)** | 2 | 250 | $1,398 | $16,776 |
| **Month 3** | 15 | 600 | $10,485 | $125,820 |
| **Month 6** | 48 | 1,050 | $33,552 | $402,624 |
| **Month 12 ($1M ARR)** | **120** | **1,563** | **$83,880** | **$1,006,560** |
