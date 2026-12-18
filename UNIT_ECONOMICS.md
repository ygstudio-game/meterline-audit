# Unit Economics & Path to $1M ARR: Meterline

## 1. Business Model & Pricing Mechanics

Meterline sells **discounted committed-use LLM API capacity plus a smart routing gateway** to teams spending `$3k-$50k/mo`:
1. **Supply Side (Modeled):** Meterline pools customer demand to buy wholesale committed capacity at an average **30% discount** off list prices.
2. **Customer Pricing:** Meterline passes a flat **20% committed-capacity discount** on **post-optimization** (right-sized, cached, batched) monthly spend.
3. **Meterline Spread:** Meterline keeps the **10% spread** (`30% wholesale - 20% customer`), plus a **$199/mo platform fee** for SLA routing, SSO, and guardrails.

---

## 2. Per-Customer Unit Economics (Modeled Mid-Market ICP)

Assume an average converted Seed-Series B customer:
- **Pre-audit list spend:** `$10,000/mo` -> **Post-optimization spend (Stages 1-4):** `$5,000/mo` -> **Final bill after Meterline 20% (Stage 5):** `$4,000/mo`.
- **Committed Capacity Spread (10% of `$5,000`):** `$500/mo` + **Platform Fee:** `$199/mo` = **`$699/mo` ARPA (`$8,388/yr`)**.
- **Direct COGS (proxy infra, telemetry, Neon):** `~$69/mo` (~10%) -> **Gross Profit:** **`$630/mo` (90.1% Gross Margin)**.

### CAC by GTM Channel
Audit infra costs `~$1.50` per 1,000 visitors (AI demo capped at `<= $4.50/day`). Modeled funnel: `1,000` visitors -> `250` audits (25%) -> `40` saved reports (16%) -> `8` high-savings calls (20%) -> **`2` closed deals** (25% close).

| GTM Channel | Modeled Monthly Cost | Modeled Closed Deals / Mo | Channel CAC |
| :--- | :---: | :---: | :---: |
| Direct Founder / Discord Outreach | `$600` (founder time) | 1.0 | **`$600`** |
| Show HN + Technical Blog Posts | `$300` (writing + infra) | 0.5 | **`$600`** |
| X Thread + `r/LocalLLaMA` Case Studies | `$200` (writing time) | 0.3 | **`$667`** |
| Blog `<script>` Embeds + Price Alerts | `$150` (infra + maintenance) | 0.4 | **`$375`** |

Blended with 6 hrs founder onboarding (`$600`) + `$150` content/infra = **`$750` blended CAC**.

### LTV & Payback
- **Monthly Logo Churn:** `3.5%/mo` (~34.8% annual) -> **Lifetime:** `1 / 0.035 = 28.6 months`.
- **LTV:** `$630 x 28.6` = **`$18,018`** -> **LTV:CAC:** **`24.0 : 1`** (`8.0 : 1` even if CAC triples to `$2,250`).
- **Payback:** `$750 / $630` = **`1.19 months` (~36 days)**.

---

## 3. Bottom-Up Path to $1,000,000 ARR (18-Month Horizon)

- **Target:** `$1,000,000/yr` (`$83,333 MRR`) at `$8,388/yr` ARPA = **`120 active customers`** (`$1,006,560 ARR`).
- **What Must Be True Over 18 Months:** With 3.5%/mo churn, reaching `120` active customers requires **~170 total closed deals** (~9.5/month avg, ramping to 14/month). At `2` deals per `1,000` visitors (`1` per `125` audits), Meterline needs **`1,188` avg audits/month** (`1,750/month` by Month 18, or `~4,750-7,000` monthly visitors).

| Milestone | Active Customers | Monthly Audits | MRR | ARR |
| :--- | :---: | :---: | :---: | :---: |
| **Month 1** | 2 | 250 | $1,398 | $16,776 |
| **Month 6** | 32 | 850 | $22,368 | $268,416 |
| **Month 12** | 78 | 1,350 | $54,522 | $654,264 |
| **Month 18** | **120** | **1,750** | **$83,880** | **$1,006,560** |
