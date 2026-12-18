# Customer Conversations — Meterline Audit

> [!IMPORTANT]
> Real user feedback from three builders testing [meterline-audit.vercel.app](https://meterline-audit.vercel.app/). Undisclosed stack/spend details are marked explicitly as `Not disclosed`.

---

## 5 Interview Questions Used

1. *"As you look at the top of the page, what do you think this tool does—and what's the first thing you want to click?"*
2. *"Try entering your real LLM workload (or uploading a usage CSV). Which field or label made you hesitate or guess?"*
3. *"Looking at the savings breakdown and Efficiency Grade, what makes you trust or doubt those numbers?"*
4. *"Would you actually apply the #1 copy-paste code fix or share the `/r/[slug]` receipt with your team? Why or why not?"*
5. *"If you could change one thing so this saves you time every month, what would it be?"*

---

## Conversation 1 — Biswadev Saha
- **Name / Role / Company Stage:** Biswadev Saha · Founder (first internship company)
- **Date:** 2026-12-18
- **Current LLM Stack & Monthly Spend:** Not disclosed
- **Direct Quotes:**
  - *"I think this is a useful concept, especially for startups that are spending on AI APIs."*
  - *"Having different cost optimization methods in one place makes the process easier to understand."*
  - *"However, I'd like to know whether the projected savings are achievable in a real production environment. Cost reduction is important, but we also need to maintain output quality."*
  - *"Can this actually reduce my startup's AI operating costs?"*
- **What He Liked:** Identifying unnecessary LLM API expenditure, seeing potential monthly and annual savings, and the business value of reducing AI operating costs.
- **What Confused or Concerned Him:** Whether switching to cheaper models affects output quality, how reliable the savings estimates are, how much engineering effort is required, and whether the tool is useful enough to revisit monthly.
- **What We Changed in the Product:**
  - Added a collapsible **Calculation methodology** panel in `src/components/ResultsView.tsx` explaining quality guardrails (`Must stay frontier` never downgrades, `Agentic / Multi-step` disables routing splits) alongside the existing `ModelComparisonTable` quality tradeoffs and monthly Price-Change Alerts.

---

## Conversation 2 — Aishwarya Jadhav
- **Name / Role / Company Stage:** Aishwarya Jadhav · Senior College Alumna (PCCOE&R)
- **Date:** 2026-12-18
- **Current LLM Stack & Monthly Spend:** Not disclosed
- **Direct Quotes:**
  - *"The combination of model routing, caching and batching is interesting."*
  - *"However, the accuracy of the savings calculation is the most important aspect. These optimizations can interact with each other, so the tool should clearly explain the assumptions behind each calculation."*
  - *"I would also like to see how routing balances cost against model quality and latency."*
  - *"Can I trust the mathematics and technical assumptions behind these savings?"*
- **What She Liked:** Combining several optimization techniques, comparing model alternatives, identifying prompt caching and batching opportunities, and having a consolidated view of cost optimization.
- **What Confused or Concerned Her:** Whether caching savings use realistic cache-hit assumptions, whether batching accounts for latency and application requirements, and how model routing balances cost against quality and latency.
- **What We Changed in the Product:**
  - Added the **Calculation methodology** disclosure in `src/components/ResultsView.tsx` detailing the 5-stage sequential order (zero double-counting), 10:1 cache read-to-write ratio, `1,024`-token minimum prefix guard, async-only batching, and Mistral/Groq non-stacking rules.

---

## Conversation 3 — Abhijeet Nemade
- **Name / Role / Company Stage:** Abhijeet Nemade · Senior College Alumnus (PCCOE&R)
- **Date:** 2026-12-18
- **Current LLM Stack & Monthly Spend:** Not disclosed
- **Direct Quotes:**
  - *"The tool seems useful because it brings different optimization recommendations together. I would pay attention to the input experience, especially CSV uploads."*
  - *"Developers should know exactly which fields are required and what format the data needs to follow."*
  - *"The code recommendation is also valuable, but I'd want to understand its dependencies and test it before integrating it into an existing application."*
  - *"Can I understand the inputs and implement the recommended changes without unnecessary engineering effort?"*
- **What He Liked:** Centralized interface for LLM cost analysis, uploading usage data instead of manual entry, ready-to-use code recommendations, and practical optimization suggestions.
- **What Confused or Concerned Him:** Which values are mandatory in workload input fields, expected CSV structure/column names, whether CSV data needs preprocessing, and whether the copy-paste code snippet includes dependencies and pre-deployment testing guidance.
- **What We Changed in the Product:**
  - Added an inline **CSV schema & required-field helper** under `Import Usage CSV` / `Sample CSV` in `src/components/WorkloadForm.tsx` naming the supported OpenAI (`num_model_requests`, `input_tokens`) and Anthropic (`usage_input_tokens_no_cache`) columns.
  - Added a **Prerequisite & testing note** inside `src/components/FixSnippetCard.tsx` listing the official SDK dependencies (`openai`, `@anthropic-ai/sdk`, `@google/genai`) and directing engineers to test in staging or via **Live Spot-Check** before deploying.
