# LLM API Pricing & Model Catalog Research (2026)

**Date Verified:** 2026-12-15  
**Scope:** Official 2026 API pricing (USD per 1M tokens), prompt/context caching (write/read/storage), Batch API discounts, stacking rules, and tier nuances across all 6 required providers for the **Meterline LLM Cost Optimizer**.

---

## Executive Summary & Cross-Provider Comparison

| Provider | Flagship Model | Input / Output ($/1M) | Mid-Tier Model | Input / Output ($/1M) | Smallest Model | Input / Output ($/1M) | Cache Read Discount | Batch Discount | Batch + Cache Stack? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | GPT-6.3 Astra | \$8.00 / \$40.00 | GPT-6.2 Sol | \$2.00 / \$10.00 | GPT-6 Luna | \$0.10 / \$0.50 | 90–95% off | 50% off | Yes (batch halves cached rate) |
| **Anthropic** | Claude Opus 5.5 *(Fable 5.2)* | \$4.00 / \$20.00 *(\$10/\$50)* | Claude Sonnet 5.5 | \$2.00 / \$10.00 | Claude Haiku 5.5 (≤100K) | \$0.10 / \$0.50 | 90–97.5% off | 50% off | **Yes** (best-effort hits) |
| **Google Gemini** | Gemini 4 Carbon / Argon | \$4.00 / \$20.00 | Gemini 4 Hydrogen | \$1.50 / \$7.50 | Gemini 3.1 Flash-Lite | \$0.25 / \$1.50 | 90–95% off | 50% off | Unverified / model-dependent |
| **Mistral AI** | Mistral Large 4 | \$0.70 / \$2.10 | Mistral Small 4 *(Med 3.5)* | \$0.15 / \$0.60 *(\$1.50/\$7.50)* | Ministral 3 (3B) | \$0.10 / \$0.10 | 90% off | 50% off | **No** |
| **DeepSeek** | DeepSeek-V4-Pro | \$1.32 / \$3.96 *(Peak)* | DeepSeek-Flash (V4.1) | \$0.30 / \$1.20 *(Peak)* | *No smaller 1st-party API* | — | ~98% off | 50% off *(Off-Peak)* | **Yes** (Off-Peak + Cache Hit) |
| **Groq** *(Open-Weight)* | Llama 3.3 70B Versatile | \$0.59 / \$0.79 | Llama 4 Scout 17B | \$0.11 / \$0.34 | Llama 3.1 8B Instant | \$0.05 / \$0.08 | 50% off *(select models)* | 50% off | **No** |
| **Together AI** *(Open-Weight)* | Llama 3.1 405B Turbo | \$3.50 / \$3.50 | Llama 3.3 70B / Llama 4 Maverick | \$1.04 / \$1.04 · \$0.27 / \$0.85 | Llama 3.1 8B *(3.2 1B/3B)* | \$0.14–\$0.18 *(\$0.06)* | Model-dependent | Up to 50% off | Unverified |

---

## 1. OpenAI

- **Official Pricing URL:** https://platform.openai.com/docs/pricing (and https://openai.com/api/pricing)
- **Date Checked:** 2026-12-15

### Standard & Batch Token Pricing (Short Context ≤ 272K Input Tokens)

| Model | Tier | Standard Input ($/1M) | Cached Input Read ($/1M) | Standard Output ($/1M) | Batch Input / Output ($/1M) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **GPT-6.3 Astra** (`gpt-6.3-astra`) | Flagship | \$8.00 | \$0.40 (0.05x) | \$40.00 | \$4.00 / \$20.00 |
| **GPT-6.2 Sol** | Mid-tier | \$2.00 | \$0.10 (0.05x) | \$10.00 | \$1.00 / \$5.00 |
| **GPT-6.1 Terra** | Mid-tier (Fast) | \$1.00 | \$0.05 (0.05x) | \$5.00 | \$0.50 / \$2.50 |
| **GPT-6 Luna** | Smallest | \$0.10 | \$0.01 (0.10x) | \$0.50 | \$0.05 / \$0.25 |

### Prompt Caching & Nuances
- **Minimum Cacheable Prefix:** 1,024 tokens (enabled automatically on supported models).
- **Cache Read:** 90–95% discount (0.05x–0.10x standard input).
- **Cache Write:** Replaces the standard input fee on the initial write request for the cached prefix:
  - **30-Minute Retention:** **1.25x** standard input (e.g., \$2.50/1M for GPT-6.2 Sol).
  - **12-Hour Retention (Responses API):** **2.5x** standard input (e.g., \$5.00/1M for GPT-6.2 Sol).
- **Long-Context Multiplier (> 272K Input Tokens):** Doubles input and cached-input rates (2x) and multiplies output rates by 1.5x for the entire request (e.g., GPT-6.3 Astra becomes \$16.00 input / \$60.00 output).
- **Batch API & Speed Tiers:** Batch API provides a flat **50% discount** on input, cached input, and output tokens. **Fast mode** (formerly Priority) costs ~2x standard pricing; **Ultrafast** scales higher.
- **Predecessor Note:** Earlier GPT-6.2 Astra was priced at \$10.00 input / \$1.00 cached / \$50.00 output; GPT-6.3 Astra reduced base rates to \$8.00 / \$0.40 / \$40.00.

---

## 2. Anthropic (Claude)

- **Official Pricing URL:** https://www.anthropic.com/pricing and https://platform.claude.com/docs/en/about-claude/pricing
- **Date Checked:** 2026-12-15

### Standard & Batch Token Pricing

| Model | Tier | Standard Input ($/1M) | Cache Read ($/1M) | Standard Output ($/1M) | Batch Input / Output ($/1M) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Claude Fable 5.1 / 5.2** | Ultra-Flagship | \$10.00 | \$0.20–\$0.25 (0.025x) | \$50.00 | \$5.00 / \$25.00 |
| **Claude Opus 5.5** | Flagship | \$4.00 | \$0.20 (0.05x) | \$20.00 | \$2.00 / \$10.00 |
| **Claude Sonnet 5.5** | Mid-tier | \$2.00 | \$0.10 (0.05x) | \$10.00 | \$1.00 / \$5.00 |
| **Claude Haiku 5.5** (≤ 100K) | Smallest | \$0.10 | \$0.01 (0.10x) | \$0.50 | \$0.05 / \$0.25 |
| **Claude Haiku 5.5** (> 100K) | Smallest (Long) | \$0.50 | \$0.05 (0.10x) | \$2.50 | \$0.25 / \$1.25 |

### Prompt Caching & Nuances
- **Cache Write:**
  - **5-Minute TTL:** **1.25x** base input price.
  - **1-Hour TTL:** **2.0x** base input price.
- **Cache Read:** **0.05x** base input on Opus 5.5 and Sonnet 5.5 (95% off), **0.025x** on Fable, **0.10x** on Haiku 5.5.
- **Batch API & Stacking:** Message Batches API gives a **50% discount** on input and output. **Prompt Caching stacks with Batch API** (cache-read multiplier applies to the already-discounted batch input rate, though batch cache hits are best-effort).
- **Modifiers:**
  - **US Data Residency (`inference_geo`):** Adds a **1.1x multiplier** across all token categories.
  - **Fast Mode (Opus 5.5):** \$8.00 input / \$40.00 output (2x standard) for up to 2.5x faster generation.

---

## 3. Google Gemini

- **Official Pricing URL:** https://ai.google.dev/pricing (and https://ai.google.dev/gemini-api/docs/pricing)
- **Date Checked:** 2026-12-15

### Standard & Batch Token Pricing (Paid Tier)

| Model | Tier | Standard Input ($/1M) | Cache Read ($/1M) | Standard Output ($/1M) | Batch Input / Output ($/1M) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Gemini 4 Carbon / Argon** | Flagship | \$4.00 | \$0.20 (0.05x, implicit) | \$20.00 | \$2.00 / \$10.00 |
| **Gemini 4 Neon** | Flagship (Fast) | \$3.00 | \$0.15 (0.05x, implicit) | \$15.00 | \$1.50 / \$7.50 |
| **Gemini 3.1 Pro** (≤ 200K) | Pro (Prev-Gen) | \$2.00 | \$0.20 (0.10x) | \$12.00 | \$1.00 / \$6.00 |
| **Gemini 4 Hydrogen** | Mid-tier | \$1.50 | \$0.075 (0.05x, implicit) | \$7.50 | \$0.75 / \$3.75 |
| **Gemini 3.8 / 3.7 / 3.6 Flash** | Mid-tier (Promo)* | \$0.75 | \$0.075 (0.10x) | \$3.75 | \$0.375 / \$1.875 |
| **Gemini 3.1 Flash-Lite** | Smallest | \$0.25 | \$0.025 (0.10x) | \$1.50 | \$0.125 / \$0.75 |

*\*Introductory pricing for Gemini 3.8/3.7/3.6 Flash is active through **December 31, 2026**; standard pricing of \$1.50 input / \$7.50 output (and \$0.15 cache read) applies starting January 1, 2027.*

### Context Caching & Nuances
- **Implicit vs. Explicit Caching:**
  - **Gemini 4 series:** Uses **implicit caching only** (automatic, **\$0 storage fee**), with a **95% discount** (0.05x) on cache reads.
  - **Gemini 3 / 2.5 series:** Supports **explicit caching** with a **90% discount** (0.10x) on cache reads plus an **hourly storage fee** per 1M tokens/hour:
    - Flash (3.8/3.6): **\$0.50/hr** through Dec 31, 2026 (\$1.00/hr starting Jan 1, 2027).
    - Flash-Lite: **\$1.00/hr**.
    - Pro (3.1 Pro): Up to **\$4.50/hr**.
- **Thinking Tokens:** Internal reasoning/thinking tokens are billed at the **output token rate**.
- **Long Context & Tools:** Gemini 3.1 Pro prompts > 200K tokens scale higher. Google Search grounding incurs separate per-request fees. Free tier on AI Studio is \$0 but allows Google to use data for product improvement.

---

## 4. Mistral AI

- **Official Pricing URL:** https://docs.mistral.ai/platform/pricing (and https://mistral.ai/pricing)
- **Date Checked:** 2026-12-15

### Standard & Batch Token Pricing (La Plateforme)

| Model | Tier | Standard Input ($/1M) | Cached Input ($/1M) | Standard Output ($/1M) | Batch Input / Output ($/1M) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Mistral Large 4** (1M ctx) | Flagship | \$0.70 | \$0.07 (0.10x) | \$2.10 | \$0.35 / \$1.05 |
| **Mistral Medium 3.5** (256K ctx) | Mid-tier (Legacy) | \$1.50 | — | \$7.50 | \$0.75 / \$3.75 |
| **Mistral Small 4** (256K ctx) | Mid-tier / Value | \$0.15 | \$0.015 (est. 0.10x) | \$0.60 | \$0.075 / \$0.30 |
| **Ministral 3 (14B)** (256K ctx) | Small / Edge | \$0.20 | — | \$0.20 | \$0.10 / \$0.10 |
| **Ministral 3 (8B)** (256K ctx) | Small / Edge | \$0.15 | — | \$0.15 | \$0.075 / \$0.075 |
| **Ministral 3 (3B)** (256K ctx) | Smallest / Edge | \$0.10 | — | \$0.10 | \$0.05 / \$0.05 |

### Prompt Caching & Nuances
- **Caching Mechanics:** Automatic prefix caching in **64-token blocks** (prompts < 64 tokens do not cache). Developers can pass `prompt_cache_key` to improve hit rates.
- **Cache Write / Read:** **No cache write surcharge** (uncached tokens bill at standard input). Cache reads bill at **10% of standard input** (90% savings).
- **Batch API & Stacking:** **50% discount** via La Plateforme (24-hour window). Batch and prompt caching **do not formally stack**.
- **Pricing Anomaly Note:** `Mistral Medium 3.5` (\$1.50/\$7.50) is priced significantly higher than the newer `Mistral Large 4` (\$0.70/\$2.10). Regional EU data-residency endpoints add ~**+10%**.

---

## 5. DeepSeek

- **Official Pricing URL:** https://api-docs.deepseek.com/quick_start/pricing
- **Date Checked:** 2026-12-15

### Peak vs. Off-Peak Token Pricing

DeepSeek consolidated `deepseek-chat` and `deepseek-reasoner` into the unified **V4** lineup (supporting both thinking and non-thinking modes, 1M context, 384K max output).

| Model | Tier | Peak Input Miss ($/1M) | Peak Input Hit ($/1M) | Peak Output ($/1M) | Off-Peak Miss / Hit / Output ($/1M) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DeepSeek-V4-Pro** (`deepseek-v4-pro`) | Flagship | \$1.32 | \$0.044 | \$3.96 | **\$0.66** / **\$0.022** / **\$1.98** |
| **DeepSeek-Flash** (`deepseek-flash` / V4.1) | Mid-tier / Chat | \$0.30 | \$0.006 | \$1.20 | **\$0.15** / **\$0.003** / **\$0.60** |

### Caching, Off-Peak ("Batch Alternative"), & Nuances
- **Context Caching:** Automatic prefix caching with **no write surcharge**. Cache hits are **~98% cheaper** than cache misses.
- **No Separate Batch Queue:** DeepSeek does not offer an asynchronous JSONL Batch API endpoint. Instead, it provides a **50% Off-Peak discount**:
  - **Peak Hours:** Mon–Fri **01:00–04:00 UTC** and **06:00–10:00 UTC** (35 hrs/week, excluding Chinese public holidays).
  - **Off-Peak Hours:** All other weekday hours, full weekends, and Chinese public holidays.
- **Smallest Model Gap:** DeepSeek's first-party API no longer hosts a smaller sub-Flash model; smaller distilled variants (e.g., R1-Distill) are only available via third-party open-weight hosts.
- **Thinking Tokens:** Internal reasoning tokens in thinking mode bill as output tokens.

---

## 6. Hosted Open-Weight (Groq & Together AI)

### A. Groq
- **Official Pricing URL:** https://groq.com/pricing and https://console.groq.com/docs/models
- **Date Checked:** 2026-12-15

| Model | Tier | Input ($/1M) | Output ($/1M) | Batch Input / Output ($/1M) | Context Window |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Llama 3.3 70B Versatile** | Flagship (70B) | \$0.59 | \$0.79 | \$0.295 / \$0.395 | 128K–131K |
| **OpenAI GPT-OSS 120B** | Large Open-Weight | \$0.33 | \$0.71 | \$0.165 / \$0.355 | 131K |
| **Llama 4 Maverick 17B** | Mid-tier (MoE) | \$0.20 | \$0.60 | \$0.10 / \$0.30 | 131K |
| **OpenAI GPT-OSS 20B** | Mid-tier | \$0.17 | \$0.36 | \$0.085 / \$0.18 | 131K |
| **Llama 4 Scout 17B** | Mid-tier (MoE) | \$0.11 | \$0.34 | \$0.055 / \$0.17 | 131K |
| **Llama 3.1 8B Instant** | Smallest (8B) | \$0.05 | \$0.08 | \$0.025 / \$0.04 | 128K–131K |

- **Batch API:** **50% discount** (24h–7d completion window).
- **Prompt Caching:** Automatic on supported models (e.g., GPT-OSS tiers) with a **50% input discount** and 2-hour inactivity TTL. **Does NOT stack with Batch API.**
- **Gap Note:** Groq's console docs list "Contact Sales" on certain enterprise rate-limit tiers for `llama-3.3-70b-versatile` and `llama-3.1-8b-instant`, while published serverless rates remain \$0.59/\$0.79 and \$0.05/\$0.08. Groq does not host Llama 3.1 405B on serverless.

### B. Together AI
- **Official Pricing URL:** https://www.together.ai/pricing
- **Date Checked:** 2026-12-15

| Model | Tier | Input ($/1M) | Output ($/1M) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Llama 3.1 405B Instruct Turbo** | Flagship (405B) | \$3.50 | \$3.50 | Symmetric I/O |
| **Llama 3.3 70B Instruct Turbo** | Large (70B) | \$1.04 | \$1.04 | Symmetric I/O |
| **Llama 4 Maverick** (17B active / 400B MoE) | Mid/Flagship MoE | \$0.27 | \$0.85 | 1M context |
| **Llama 4 Scout** (17B active / 109B MoE) | Mid-tier MoE | \$0.18 | \$0.59 | Long context |
| **Llama 3.1 8B Instruct Turbo** | Smallest (8B) | \$0.14–\$0.18 | \$0.14–\$0.18 | Varies slightly by turbo tag |
| **Llama 3.2 1B / 3B Instruct** | Ultra-Small | \$0.06 | \$0.06 | Symmetric I/O |

- **Batch API:** Up to **50% discount** via JSONL upload (24h SLA, 7-day file retention).
- **Prompt Caching:** Automatic on serverless models that explicitly list a "Cached input pricing" column on Together's rate card (and enabled by default on dedicated GPU endpoints). Exact per-model cached read percentages vary by model and were not uniformly published across all Llama variants.

---

## 7. Identified Gaps & Modeling Recommendations for Meterline

1. **Stacking Rules Differ by Provider:**
   - **Anthropic & OpenAI:** Batch (50% off) and Cache Read discounts stack.
   - **Mistral & Groq:** Batch and Prompt Caching explicitly **do not stack**.
   - **DeepSeek:** Off-Peak (50% off) stacks with Cache Hits, but requires time-window scheduling (UTC) rather than an async queue.
2. **Cache Write & Storage Mechanics:**
   - **OpenAI & Anthropic** charge a **cache write multiplier** (1.25x short TTL, 2.0x–2.5x long TTL), meaning caching only saves money if `cache_hits >= 1–2` within the TTL.
   - **Gemini 3.x** charges an **hourly storage fee** (\$0.50–\$4.50 / 1M tokens / hr) for explicit caching, whereas **Gemini 4, Mistral, DeepSeek, and Groq** have **\$0 write/storage fees**.
3. **Long-Context Cliffs:**
   - **OpenAI:** > 272K input tokens triggers 2x input / 1.5x output.
   - **Anthropic Haiku 5.5:** > 100K tokens jumps 5x (\$0.10 → \$0.50 input).
   - **Gemini 3.1 Pro:** > 200K tokens scales higher.
4. **Reasoning / Thinking Tokens:** Gemini and DeepSeek bill internal thinking tokens at **output token rates**, which can dramatically inflate effective output-to-input ratios for reasoning workloads.
