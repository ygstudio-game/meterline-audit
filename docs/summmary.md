This document provides the assignment details for Round 1 of the **Web Development Intern** hiring process at **Meterline** (a fictional company).

### **Overview & Goal**

  * **Project**: Build an **LLM Cost Optimizer**, a free public web application designed to help users calculate their current LLM API spend, identify cheaper alternative models, apply cost-saving levers (caching, batch pricing, routing, committed capacity), and estimate overall savings.
  * **Role/Purpose**: Serves as a real-world product build and a lead-generation tool for Meterline.
  * **Timeline**: 6 days from release, due by 11:59 PM IST.

-----

### **Key Requirements & MVP Features**

1.  **Workload Input**: Manual form supporting models from at least six providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight models like Llama) across flagship, mid-tier, and small models. Collects request counts, input/output tokens, task types, quality needs, and caching/batch parameters.
2.  **Plain-English Intake (AI Feature)**: Text-box allowing users to describe their workload in natural language. Uses an LLM to parse into structured output validated against a schema, with manual form fallbacks.
3.  **Deterministic Cost Engine**: Calculates current vs. optimized spend based on model downgrades, prompt caching, batch pricing, routing, and Meterline’s flat 20% committed capacity discount.
4.  **Results Page**: Features headline numbers (monthly spend, annual savings), per-line breakdowns, a comparison of top three options, visual charts, and targeted CTAs.
5.  **Lead Capture & Abuse Protection**: Stores lead info in a real backend, sends report links via transactional email, and enforces rate limits and daily LLM spend caps ($5/day).
6.  **Shareable Result URL**: Generates public URLs with Open Graph social card previews while stripping out private user details.

-----

### **Submission & File Structure**

Submissions are made via a single Google Form response containing a public GitHub repository link and a live deployed URL. Strict root-level Markdown documentation files are required:

  * **Engineering**: `README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md` (daily entries for all 6 days), `RETRO.md`, `TESTS.md` (minimum 8 automated tests), `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, and `.github/workflows/ci.yml`.
  * **Entrepreneurial**: `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md` (notes from 3 real interviews), `LANDING_COPY.md`, and `METRICS.md`.

-----

### **Evaluation Rubric (100 Points Total)**

  * **Entrepreneurial Thinking (25 pts)**: GTM strategy, unit economics, metrics, landing copy, and real customer conversations.
  * **Engineering Skills (15 pts)**: Git hygiene, green CI pipeline, tests, working deployment, and accessibility.
  * **Thinking (15 pts)**: Architecture depth, decision trade-offs, and retro reflection quality.
  * **Programming Skills (15 pts)**: Code quality, type safety, sensible abstractions, and bug-free logic.
  * **AI Judgment (10 pts)**: Reliable schema validation, bounded cost, graceful fallback, and keeping AI out of math logic.
  * **Cost Engine Quality (10 pts)**: Accurate per-token pricing logic and defensible model quality tiering.
  * **Discipline & Effort (10 pts)**: Consistent commits across 5+ days, 6 daily build-log entries, and feature completeness.
