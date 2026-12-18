# Product & Growth Metrics — Meterline Audit

## 1. North Star Metric

> **Qualified High-Savings Leads Generated per Week (`>= $1,000/mo` identified savings with email captured)**

### Why This Is the North Star (and Why We Never Use DAU)
- **Why not DAU?** An LLM cost audit is an episodic architectural and procurement workflow—engineers run it when shipping a new AI feature, reviewing monthly cloud bills, or responding to a provider price drop. Tracking DAU would incentivize spammy gamification instead of real savings.
- **Why Qualified High-Savings Leads (`>= $1,000/mo`)?**
  - It measures **genuine user value** (the visitor trusted the 5-stage deterministic breakdown enough to enter their work email and inspect their savings).
  - It directly predicts **Meterline revenue** (teams saving `$1,000+/mo` match our Seed–Series B ICP where Meterline's 20% committed capacity + routing gateway delivers immediate ROI).

---

## 2. Three Input Metrics That Drive the North Star

| Input Metric | Definition | Target | Why It Moves the North Star |
| :--- | :--- | :---: | :--- |
| **1. Audit Activation Rate** | `%` of landing visitors who run a meaningful audit (load a preset, import a usage CSV, parse plain English, or edit `>= 1` workload field) | **>= 30%** | Visitors who see their own numbers in `< 30s` convert 4× higher than visitors reading static copy. |
| **2. Audit-to-Report Capture Rate** | `%` of completed audits (`>= $50/mo` spend) that save a shareable `/r/[slug]` link or submit an email | **>= 15%** | Captures intent for both immediate follow-up (`>= $1k/mo` call) and automated Price-Change Alerts. |
| **3. Receipt Viral / Share Factor** | `%` of saved `/r/[slug]` reports opened by `>= 2` unique IPs (Slack/CTO/team review) | **>= 25%** | Proves the Thermal Audit Receipt travels internally to the financial buyer (VP Eng / CTO) and brings in referral traffic. |

---

## 3. Operational & Trust Guardrails

- **Median Time-to-First-Audit:** `< 45 seconds` from landing to viewing the Waste Waterfall and Efficiency Grade.
- **AI Intake Fallback Rate:** `< 5%` of `/api/parse-workload` calls falling back due to schema mismatch or timeout (logged without storing prompt PII).
- **Daily AI Demo Spend:** Strictly `<= $4.50/day` soft cap (`< $5.00/day` hard ceiling) across Plain-English Intake and Live Spot-Check so unit acquisition cost stays near `$0`.
