# Meterline Audit — Design Specification (v2 — Fact-Checked & Red-Teamed)

**Date:** 2026-12-15  
**Project:** Meterline LLM Cost Optimizer (Credex Round 1, 6-Day Build)  
**Product Name:** **Meterline Audit**  
**Status:** Ready for Approval

---

## 1. Intent & Why
Teams building on LLM APIs pick a frontier model at launch and never revisit it—sending simple classification, extraction, and batch jobs to flagship models without prompt caching, batch pricing, or routing. **Meterline Audit** is a free, public, Product-Hunt-ready web app that diagnoses an engineer's LLM workload in seconds, shows exact non-double-counted monthly/annual savings, provides an actionable fix snippet, and captures high-intent leads for **Meterline** (committed-use capacity + routing gateway).

### Goals
* Deliver all 6 required MVP features end-to-end with zero login friction.
* Beat generic static calculators via **exact 5-stage multiplicative math**, **LLM Waste Waterfall**, **API Efficiency Grade (`A–F`)**, **Copy-Paste Fix Snippet**, and a **Thermal Cost Audit Receipt** (`/r/[slug]` + dynamic `next/og` card).
* Hit Lighthouse mobile targets: **Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90**.
* Enforce strict **≤ \$5.00/day** LLM spend cap, per-IP rate limiting, and zero PII on public URLs.

### Non-Goals & Anti-Goals
* No LLM inside cost math or recommendations (100% deterministic TypeScript).
* No double-counted savings (never add naive percentages).
* No login wall before seeing results; email is requested only *after* results render.
* No invented savings when a stack is already efficient (< \$50/mo savings).

---

## 2. Approaches Considered & Selected Stack

### Selected: Approach A — Next.js 15 + Neon Postgres + Vercel Hobby (`next/og`)
* **Framework:** Next.js 15 (App Router, TypeScript), Tailwind CSS, shadcn/ui (Radix primitives).
* **Database:** **Neon Serverless Postgres** (`@neondatabase/serverless` HTTP driver) + **Drizzle ORM** (chosen over Supabase Free so the DB never auto-pauses after 7 days of inactivity).
* **Deployment & OG Cards:** **Vercel Hobby** with built-in `next/og` (Satori **Flexbox-only**, bundled local `.ttf` font, `try/catch` fallback card, explicit `twitter: { card: 'summary_large_image' }`).
* **Email Delivery (Single Lean Adapter):** `sendReportEmail()` uses **Nodemailer SMTP (Gmail App Password)** if `SMTP_USER`/`SMTP_PASS` are set (delivers to any reviewer email without needing a custom domain) OR **Resend** if `RESEND_API_KEY` + verified `EMAIL_FROM` are set. Plain HTML/text—no React Email bloat.
* **Plain-English Intake LLM:** `gpt-4.1-nano` (or `gemini-2.5-flash-lite`) with **Zod** structured output validation and automatic manual-form fallback.

*(Alternative B — Cloudflare Workers/D1 + Satori — was rejected due to OpenNext/WASM bundling friction for `next/og` under a 6-day deadline.)*

---

## 3. Canonical Model Catalog (Fact-Checked Dec 15, 2026)
All 6 required providers with **flagship, mid-tier, and smallest** models (exact rates in `docs/research/01-pricing-and-models.md`, reconciled against official docs):
* **OpenAI:** `gpt-6.3-astra` ($8/$40, cached $0.40, write 1.25×/2.5×, batch stacks) · `gpt-6.2-sol` ($2/$10, cached $0.10, batch stacks) · `gpt-6-luna` ($0.10/$0.50, cached $0.01, write 1.25×/2.5×, batch stacks).
* **Anthropic:** `claude-opus-5-5` ($4/$20, 0.05× read) · `claude-sonnet-5-5` ($2/$10, 0.05× read) · `claude-haiku-5-5` ($0.10/$0.50 ≤100K; $0.50/$2.50 >100K, 0.10× read). All 1.25×/2.0× write, batch 50% stacks.
* **Google Gemini:** `gemini-4-carbon` ($4/$20, 0.05× implicit read) · `gemini-4-hydrogen` ($1.50/$7.50, 0.05× implicit read) · `gemini-3.1-flash-lite` ($0.25/$1.50, 0.10× read). Batch 50% stacks with caching.
* **Mistral AI:** `mistral-large-4` ($0.70/$2.10, $0.07 cached) · `mistral-small-4` ($0.15/$0.60, `supports_caching: false`) · `ministral-3-3b` ($0.10/$0.10). Batch 50% **does NOT stack** with caching.
* **DeepSeek:** `deepseek-v4-pro` ($1.32/$3.96 Peak, $0.66/$1.98 Off-Peak) · `deepseek-flash` ($0.30/$1.20 Peak, $0.15/$0.60 Off-Peak) · Hosted smallest (`deepseek-r1-distill-llama-8b` / Groq `llama-3.1-8b-instant` or DeepSeek-Flash as smallest first-party, explicitly noted in `MODEL_TIERS.md` & `PRICING_SOURCES.md`). Off-Peak 50% stacks with ~98% cache hit.
* **Hosted Open-Weight (Groq):** `llama-3.3-70b-versatile` ($0.59/$0.79) · `llama-4-maverick-17b-128e-instruct` ($0.20/$0.60) · `llama-4-scout-17b-16e-instruct` ($0.11/$0.34) · `llama-3.1-8b-instant` ($0.05/$0.08). Batch 50% **does NOT stack** with caching.

---

## 4. Core Features & Edge-Case Hardening

### Feature 1: Multi-Line Workload Input Form
* Collects: provider/model, requests/month, avg input & output tokens, task type (6 types), quality requirement (3 tiers), repeated prefix %, batchable % (≤24h).
* `{ lines, inferredFields }` persists in `localStorage`; editing a field clears its `inferred` badge.
* **1-Click Realistic Presets:** *Support Bot*, *RAG Copilot*, *Nightly Tagger*, *Agentic Loop*.

### Feature 2: Plain-English Intake (The Only AI Feature)
* Supports `ENABLE_AI_INTAKE=false` (or missing API key) for clean **"AI turned off"** mode with manual form.
* `POST /api/parse-workload` validates `10–1500` chars, checks per-IP rate limit + `$4.50/day` circuit breaker, logs worst-case fallback cost if an LLM call times out/aborts, validates JSON with Zod, and shows editable inferred fields *before* calculation.

### Feature 3: Deterministic 5-Stage Cost Engine (`src/lib/cost-engine/`)
Strict sequential order so $\Delta C_{\text{downgrade}} + \Delta C_{\text{routing}} + \Delta C_{\text{cache}} + \Delta C_{\text{batch}} + \Delta C_{\text{ML}} = C_0 - C_{\text{final}}$:
1. **Stage 1 — Unified Model Downgrade & Routing Allocation:**
   * Decomposed cleanly for the Waste Waterfall: $\Delta_{\text{downgrade}} = C(m_0) - C(m_{\text{hard}})$ and $\Delta_{\text{routing}} = C(m_{\text{hard}}) - C(\alpha_{\text{easy}} m_{\text{easy}} + (1-\alpha_{\text{easy}}) m_{\text{hard}})$.
   * Conservative routing split (`α_easy = 0.50` for `chat`/`RAG` when quality allows, citing `lm-sys/RouteLLM` `arXiv:2406.18665` which achieves 35–85% cost savings at 95% quality); **sticky-session rule (`α_easy = 0`) for `agentic/multi-step`** to prevent KV cache flapping.
2. **Stage 2 — Long-Context Rate Resolution:** Applied consistently to **both** baseline $C_0$ and optimized paths when `t_in > threshold`.
3. **Stage 3 — Prompt Caching (Input Only):** Requires `t_in * repeatedPrefixPct >= m.minCacheTokens`, uses fixed reads-per-write ratio `r_rw = 10` for explicit TTLs, and enforces **Break-Even Guard**.
4. **Stage 4 — Batch / Off-Peak Pricing:** Enforces **Provider Stackability Matrix** (stacks on OpenAI/Anthropic/Gemini; non-stackable on Mistral/Groq; DeepSeek maps `batchablePct` to 50% Off-Peak window).
5. **Stage 5 — Meterline 20% Committed Capacity Discount:** Applied last (`0.80 × net`).

### Feature 4: Results Page (Screenshot-Worthy)
* **Headline Metrics + API Efficiency Grade (`A–F`)** + **LLM Waste Waterfall SVG** (inline SVG, zero heavy chart library).
* **60fps Client-Side Sensitivity Sliders:** Uses pure TS `cost-engine` locally (never writes to DB on drag), labeled *"Preview only — save to update share link"*.
* **Per-Line Breakdown + Top-3 Model Comparison:** Deterministic cheapest-3 across all 6 providers meeting `MinTier(task_type, quality_need)`, showing price, quality tier, and 1-line trade-off.
* **10-Line Copy-Paste Fix Snippet** for the #1 savings lever.
* **All 3 Conditional CTA Bands:**
  * **> \$1,000/mo:** Prominent Meterline committed-capacity + call booking CTA.
  * **\$50–\$1,000/mo:** Save report + self-serve fix snippet + optional Meterline waitlist.
  * **< \$50/mo or optimal:** Honest message + *"Tell me when prices drop for my stack"* alert signup.

### Feature 5 & 6: Lead Capture, Abuse Protection & Public `/r/[slug]`
* Drizzle tables: `reports`, `leads` (`email`, `company`, `role`, `monthly_spend_band`, `lead_type: 'report_save' | 'price_alert'`, `email_status`), `rate_limits`, `llm_usage_daily`.
* Rate limits on **both** `/api/parse-workload` (5/15m, 20/day), `/api/calculate` (30/min), and `/api/leads` (5/hr) per hashed IP, plus hard ≤ \$5.00/day cap.
* `/r/[slug]` and `/r/[slug]/opengraph-image` query **only** `reports` (never `leads`), guaranteeing zero PII exposure.

---

## 5. Verification, CI & 6-Day Discipline
* **Tests (`TESTS.md`, targeting 12+):** Vitest unit tests covering all 5 cost-engine stages, zero-double-counting invariant, cache min-prefix guard, long-context baseline parity, provider stackability matrix, Zod intake validation/fallback, PII stripping, and spend-cap circuit breaker.
* **Deterministic CI (`.github/workflows/ci.yml`):** `eslint` + `tsc --noEmit` + `vitest run` + `next build` (always green on `main`). Playwright + `@axe-core/playwright` + Lighthouse Mobile run against live Vercel URL.
* **6-Day Milestones:** Day 1 (Scaffold + Cost Engine + Interview outreach) → Day 2 (`PRICING_SOURCES.md` + `MODEL_TIERS.md` + Form/Presets) → Day 3 (Plain-English AI Intake + Abuse Cap + Neon DB) → Day 4 (Results Page + Waterfall + Fix Snippet + `PROMPTS.md`) → Day 5 (`/r/[slug]` + `next/og` + Email + Entrepreneurial docs) → Day 6 (Lighthouse ≥85/90/90 + E2E + Video/Screenshots + `RETRO.md`).
