# Landing Copy & Messaging — Meterline Audit

## 1. Above-the-Fold Copy

- **Hero Headline (6 words):**
  > Stop overpaying 60% on LLM APIs.
- **Subheadline (22 words):**
  > Audit your monthly spend across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq with zero double-counting and deterministic 5-stage math.
- **Primary CTA:**
  > Save & Copy Share Link →
- **Secondary Cold-Start Action (Top Bar):**
  > Load Example Workload

*(In the live app, the interactive 60/40 calculator and live savings receipt appear immediately at the top of the screen so visitors can test an audit within 2 seconds without scrolling past a marketing hero.)*

---

## 2. Three-Tier Conditional Lead-Capture Copy

| Savings Tier | Trigger Condition | Headline | Primary CTA |
| :--- | :--- | :--- | :--- |
| **High Savings** | `>= $1,000/mo` saved | *Lock in `$X/mo` in savings with Meterline* | `Email Report & Request Meterline Call →` |
| **Standard Savings** | `$50–$999/mo` saved | *Email this audit report to yourself or your team* | `Email Report Link →` |
| **Lean Stack** | `< $50/mo` saved | *Your stack is already lean* | `Notify Me on Price Drops →` |

---

## 3. Social Proof (Explicitly Mocked Placeholder Copy)

> [!NOTE]
> **Mocked Placeholder Notice:** The testimonials below are **mocked examples** drafted for launch-page layout review and are **not** real customer quotes. Real user quotes will live exclusively in `CUSTOMER_CONVERSATIONS.md`.

- *"We thought prompt caching + batching would cut our bill by 85%, but Meterline showed our system prompt was under 1,024 tokens and our agentic loop couldn't switch models mid-turn. Switching our RAG tier still saved us $2,400/mo."* — **[Mocked] Engineering Lead, B2B SaaS**
- *"Uploaded our OpenAI usage CSV and got an A–F receipt link I could drop straight into our sprint review."* — **[Mocked] Staff AI Engineer, DevTools**

---

## 4. Five-Question FAQ (Accuracy, Privacy & How It Works)

1. **How accurate are the savings numbers?**
   All calculations use official Dec 2026 provider rate cards (`PRICING_SOURCES.md`) and sequential 5-stage math so discounts never double-count. Where a provider does not stack batching on cached tokens (Mistral, Groq) or requires a minimum cacheable prefix (`1,024` tokens), the engine enforces those exact constraints.
2. **Do you use an LLM to calculate my bill?**
   No. An LLM is used **only** if you choose to type a plain-English description to pre-fill the form (with `Inferred` badges for review) or run the optional Live Spot-Check. Every dollar figure is 100% deterministic TypeScript.
3. **What data do you store? Are my prompts or email exposed on share links?**
   We never ask for or store your production prompts. When you save a shareable report (`/r/[slug]`), only the sanitized workload parameters and cost breakdown are stored in Postgres. Your email, company name, and role are stripped from public report URLs and OpenGraph images.
4. **Is it safe to paste my own API key in Live Spot-Check?**
   You don't need to paste any key to use the built-in Gemini tier comparison. If you optionally enter your own key in the BYOK panel, it stays in React component memory for that request and is never saved to `localStorage`, database tables, or logs.
5. **How does Meterline actually deliver the extra 20% discount?**
   Meterline pools committed-use API capacity across providers and pairs it with a smart routing gateway, passing a 20% committed-capacity discount on top of model right-sizing, caching, and batching.
