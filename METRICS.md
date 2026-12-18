# Product & Growth Metrics: Meterline Audit

## 1. North Star Metric

> **Qualified High-Savings Leads Generated per Week (`>= $1,000/mo` identified savings with email captured)**

### Why This Is the North Star (and Why We Never Use DAU)
- **Why not DAU?** An LLM cost audit is an episodic architectural and procurement workflow. Engineers run it when shipping a new AI feature, reviewing monthly cloud bills, or reacting to a provider price drop. Tracking DAU would push us toward noisy gamification instead of real cost savings.
- **Why Qualified High-Savings Leads (`>= $1,000/mo`)?**
  - It proves **real user value**: the visitor trusted the 5-stage deterministic breakdown enough to enter their work email and save the audit.
  - It directly predicts **Meterline revenue**: teams saving `$1,000+/mo` match our Seed-Series B ICP where Meterline's 20% committed capacity and routing gateway pay off immediately.

---

## 2. Three Input Metrics That Drive the North Star

| Input Metric | Definition | Target | Why It Moves the North Star |
| :--- | :--- | :---: | :--- |
| **1. Audit Activation Rate** | `%` of landing visitors who run a meaningful audit (load an example preset, import a usage CSV, parse plain English, or edit `>= 1` workload field) | **>= 30%** | Visitors who test their own numbers within 30 seconds reach the savings breakdown and email capture without bouncing on static copy. |
| **2. Audit-to-Report Capture Rate** | `%` of completed audits (`>= $50/mo` identified savings) that save a shareable `/r/[slug]` link or submit an email | **>= 15%** | Captures intent for both immediate Meterline follow-up (`>= $1,000/mo` savings tier) and automated Price-Change Alerts. |
| **3. Receipt Team-Share Rate** | `%` of saved `/r/[slug]` reports opened by `>= 2` unique IPs (Slack, CTO, or sprint review) | **>= 25%** | Shows the audit receipt travels internally to the budget decision-maker (VP Eng / CTO) and brings in referral traffic. |

---

## 3. Operational & Trust Guardrails

- **Median Time-to-First-Audit:** `< 45 seconds` from landing to viewing the Waste Waterfall and Efficiency Grade.
- **AI Intake Fallback Rate:** `< 5%` of `/api/parse-workload` calls falling back due to schema mismatch or timeout (logged without storing prompt PII).
- **Daily AI Demo Spend:** Strictly `<= $4.50/day` soft cap (`< $5.00/day` hard ceiling) across Plain-English Intake and Live Spot-Check so acquisition cost stays near `$0`.
