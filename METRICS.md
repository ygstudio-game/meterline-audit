# Product & Growth Metrics: Meterline Audit

## 1. North Star Metric

> **Qualified High-Savings Leads Generated per Week (`>= $1,000/mo` identified savings with email captured)**

### Why This Is the North Star (and Why Not DAU)
- **Why not DAU?** An LLM cost audit is an episodic architectural workflow run during launches, monthly bill reviews, or provider price drops. Optimizing for DAU would encourage noisy gamification instead of real savings.
- **Why Qualified High-Savings Leads (`>= $1,000/mo`)?** It proves the visitor trusted the 5-stage deterministic breakdown enough to enter a work email and matches our Seed-Series B ICP where Meterline's 20% discount pays off immediately.

---

## 2. Three Input Metrics

| Input Metric | Definition | Target | Why It Moves the North Star |
| :--- | :--- | :---: | :--- |
| **1. Audit Activation Rate** | `%` of visitors who load a preset, import a CSV, parse plain English, or edit `>= 1` workload field | **>= 30%** | Visitors who test their own numbers in `< 30s` reach the savings breakdown instead of bouncing on static copy. |
| **2. Audit-to-Report Capture Rate** | `%` of completed audits (`>= $50/mo` savings) that save `/r/[slug]` or submit an email | **>= 15%** | Captures intent for high-savings calls (`>= $1,000/mo`) and automated Price-Change Alerts. |
| **3. Receipt Team-Share Rate** | `%` of saved `/r/[slug]` reports opened by `>= 2` unique IPs | **>= 25%** | Shows receipts travel internally to the CTO/VP Eng and drive referral traffic. |

---

## 3. Guardrails, Instrumentation & Pivot Trigger

- **Guardrails:** Median time-to-first-audit `< 45s`, AI intake fallback rate `< 5%`, daily AI demo spend `<= $4.50/day`.
- **What We Would Instrument First:** Funnel events (`preset_loaded`, `csv_imported`, `ai_intake_parsed` / `ai_intake_fallback`, `report_saved` with savings bucket, `lead_submitted`) plus `public_report_viewed` on `/r/[slug]` (distinct hashed IPs per slug, zero prompt/email PII).
- **What Number Would Make Us Change Direction:** If **Audit-to-Report Capture Rate** stays **below 5%** across 200+ audits (or `< 10%` of `>= $1,000/mo` audits request a call), we would replace *"Request a Meterline Call"* with a self-serve **Meterline Gateway Trial Key** benchmarking latency and cost on one live endpoint.
