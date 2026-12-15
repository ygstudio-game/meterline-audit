# Quality Tiers, Benchmark Evidence & Deterministic Cost Engine Math

> **Document Purpose:** Research & specification deliverable for the **Meterline LLM Cost Optimizer** (`MODEL_TIERS.md`, `PRICING_SOURCES.md`, and deterministic `costEngine` implementation).  
> **Research Date:** December 2026  
> **Scope:** 6 Providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Meta Llama via Groq / Together AI) × 3 Quality Tiers × 6 Task Types + Zero-Double-Counting Cost Engine Specification.

---

## 1. Benchmark & Leaderboard Evidence Base (2026)

To ensure Meterline's model tiering is defensible rather than arbitrary, every model placement is anchored to public, contamination-resistant 2026 leaderboards and official provider documentation:

| Benchmark / Leaderboard | What It Measures | Primary Relevance to Meterline Task Types | Reference URL |
| :--- | :--- | :--- | :--- |
| **Artificial Analysis Intelligence Index (v5.0+)** | Composite score (25% Knowledge Work, 25% Coding, 25% Science, 25% General Knowledge) + Speed, TTFT, Cost/Task | Overall tiering (`Frontier` vs `Strong Mid-Tier` vs `Fast/Economy`) & cost-efficiency frontier | https://artificialanalysis.ai/leaderboards/models |
| **Arena AI (formerly LMSYS Chatbot Arena)** | Crowdsourced blind Elo preference across General Text, Coding, WebDev, and Agent Arena | `chat`, `summarisation`, `agentic/multi-step` human preference | https://arena.ai/leaderboard |
| **SWE-bench Verified & Pro** | Real-world multi-file GitHub issue resolution in repository harnesses | `code generation`, `agentic/multi-step` | https://www.swebench.com/ |
| **LiveCodeBench** | Contamination-free competitive programming (LeetCode, AtCoder, Codeforces) `pass@1` | `code generation` | https://livecodebench.github.io/leaderboard.html |
| **MMLU-Pro** | 10-choice graduate-level academic reasoning across 14 domains | `RAG/Q&A`, `classification/extraction` | https://huggingface.co/spaces/TIGER-Lab/MMLU-Pro |
| **GPQA Diamond** | Expert-written, Google-proof PhD-level Biology, Physics, Chemistry Q&A | `RAG/Q&A` (high-complexity), `Frontier` reasoning gate | https://www.kaggle.com/benchmarks/gpqa |
| **Terminal-Bench & GDPval-AA** | Autonomous CLI/terminal execution and real-world occupational Elo | `agentic/multi-step` | https://artificialanalysis.ai/evaluations/gdpval-aa |

### Official Provider Pricing & Feature Documentation
- **OpenAI:** [API Pricing](https://openai.com/api/pricing/) | [Prompt Caching](https://platform.openai.com/docs/guides/prompt-caching) | [Batch API](https://platform.openai.com/docs/guides/batch)
- **Anthropic:** [Claude Pricing](https://docs.anthropic.com/en/docs/about-claude/pricing) | [Prompt Caching](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching) | [Message Batches](https://docs.anthropic.com/en/docs/build-with-claude/batch-processing)
- **Google Gemini:** [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) | [Context Caching](https://ai.google.dev/gemini-api/docs/caching) | [Batch API](https://ai.google.dev/gemini-api/docs/batch-api)
- **DeepSeek:** [DeepSeek Pricing & Peak/Off-Peak](https://api-docs.deepseek.com/quick_start/pricing) | [Context Caching on Disk](https://api-docs.deepseek.com/guides/kv_cache)
- **Mistral AI:** [Mistral Pricing](https://mistral.ai/pricing) | [Batch Inference](https://docs.mistral.ai/capabilities/batch/)
- **Groq (Hosted Llama / Open Weights):** [Groq Pricing](https://groq.com/pricing) | [Batch Processing](https://console.groq.com/docs/batch)
- **Together AI (Hosted Llama / Open Weights):** [Together Pricing](https://www.together.ai/pricing) | [Serverless Models](https://docs.together.ai/docs/serverless-models) | [Batch Inference](https://docs.together.ai/docs/batch-inference)

---

## 2. Model Catalog & 2026 Normalized Pricing Table

All prices below are in **USD per 1 Million Tokens ($ / 1M tokens)** for standard context windows (below long-context threshold multipliers).

| Tier | Provider | Model ID (Display Name) | Input $/1M | Cache Read $/1M (Mult) | Cache Write Mult | Output $/1M | Batch Discount | Batch Stacks w/ Cache? | Min Cache Tokens | Long-Context Threshold |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Frontier** | OpenAI | `gpt-6-astra` (GPT-6 Astra) | $10.00 | $1.00 (`0.10×`) | `1.25×` (30m) / `2.50×` (12h) | $50.00 | 50% | Yes | 1,024 | 272K (2× in / 1.5× out) |
| **Frontier** | Anthropic | `claude-fable-5-1` (Claude Fable 5.1) | $10.00 | $0.25 (`0.025×`) | `1.25×` (5m) / `2.00×` (1h) | $50.00 | 50% | Yes | 1,024 | Standard |
| **Frontier** | Anthropic | `claude-opus-5-5` (Claude Opus 5.5) | $4.00 | $0.20 (`0.05×`) | `1.25×` (5m) / `2.00×` (1h) | $20.00 | 50% | Yes | 1,024 | Standard |
| **Frontier** | Google | `gemini-4-carbon` (Gemini 4 Carbon) | $4.00 | $0.20 (`0.05×`) | `1.25×` (explicit) / `0×` (implicit) | $20.00 | 50% | Yes | 1,024 | 200K+ |
| **Frontier** | DeepSeek | `deepseek-v4-pro` (DeepSeek V4 Pro)* | $0.66 | $0.022 (`0.033×`) | `1.00×` (auto disk) | $1.98 | 0% (Off-Peak 50% vs Peak)* | N/A | Auto | 1M native |
| **Strong Mid-Tier** | OpenAI | `gpt-6-1-sol` (GPT-6.1 Sol) | $2.00 | $0.10 (`0.05×`) | `1.25×` (30m) | $10.00 | 50% | Yes | 1,024 | 272K |
| **Strong Mid-Tier** | Anthropic | `claude-sonnet-5-5` (Claude Sonnet 5.5) | $2.00 | $0.10 (`0.05×`) | `1.25×` (5m) / `2.00×` (1h) | $10.00 | 50% | Yes | 1,024 | Standard |
| **Strong Mid-Tier** | Google | `gemini-4-neon` (Gemini 4 Neon) | $3.00 | $0.15 (`0.05×`) | `1.25×` / `0×` implicit | $15.00 | 50% | Yes | 1,024 | 200K+ |
| **Strong Mid-Tier** | Google | `gemini-4-hydrogen` (Gemini 4 Hydrogen) | $1.50 | $0.075 (`0.05×`) | `1.25×` / `0×` implicit | $7.50 | 50% | Yes | 1,024 | 200K+ |
| **Strong Mid-Tier** | Mistral | `mistral-large-3` (Mistral Large 3) | $0.50 | $0.05 (`0.10×`) | `1.00×` | $1.50 | 50% | Yes | Block (64) | 128K |
| **Strong Mid-Tier** | Meta / Together | `llama-4-maverick` (Llama 4 Maverick 17B/400B MoE) | $0.27 | N/A (best-effort) | N/A | $0.85 | 50% (Together) | No | N/A | 1M |
| **Fast / Economy** | OpenAI | `gpt-6-luna` (GPT-6 Luna) | $0.10 | $0.01 (`0.10×`) | `1.00×` (no write fee) | $0.50 | 50% | Yes | 1,024 | 272K |
| **Fast / Economy** | Anthropic | `claude-haiku-5-5` (Claude Haiku 5.5) | $0.10 | $0.01 (`0.10×`) | `1.25×` (5m) / `2.00×` (1h) | $0.50 | 50% | Yes | 1,024 | 100K+ |
| **Fast / Economy** | Google | `gemini-3-5-flash-lite` (Gemini 3.5 Flash-Lite) | $0.30 | $0.03 (`0.10×`) | `0×` implicit | $2.50 | 50% | Yes | 1,024 | 1M |
| **Fast / Economy** | Mistral | `mistral-small-4` (Mistral Small 4) | $0.15 | $0.015 (`0.10×`) | `1.00×` | $0.60 | 50% | Yes | Block (64) | 128K |
| **Fast / Economy** | DeepSeek | `deepseek-flash` (DeepSeek V4.1 Flash)* | $0.15 | $0.003 (`0.02×`) | `1.00×` (auto disk) | $0.60 | 0% (Off-Peak 50% vs Peak)* | N/A | Auto | 128K+ |
| **Fast / Economy** | Meta / Groq & Together | `llama-4-scout` (Llama 4 Scout 17B/109B MoE) | $0.11 | N/A (Groq) / Best-effort | N/A | $0.34 | 50% | **No (Groq)** | N/A | 1M–10M |

*\*DeepSeek Pricing Note:* DeepSeek uses **Off-Peak** (default listed above, outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri) vs. **Peak** (2× rates: Pro `$1.32/$3.96`, Flash `$0.30/$1.20`), rather than a separate 24-hour Batch API.

---

## 3. Quality Tier Matrix Across All 6 Task Types

### 3.1 Tier Definitions & Quality Floor Policy
- **`Frontier`**: Maximum reasoning depth, multi-step planning, and SOTA SWE/GPQA/Agentic scores (~60–65 on Artificial Analysis Intelligence Index v5.0+, >1500 Elo on Arena AI). Used when errors are expensive or reasoning depth directly determines success.
- **`Strong Mid-Tier`**: High-efficiency workhorses (~95–99% of Frontier quality on standard enterprise tasks, e.g., Claude Sonnet 5.5 at 1844 Elo vs Opus 5.5 at 1846 Elo on GDPval-AA, while costing 50–90% less and using ~30% fewer tokens).
- **`Fast/Economy`**: High-throughput, low-latency, low-cost models ($0.10–$0.30/1M input) for deterministic, bounded, or high-volume workloads where Frontier reasoning adds latency and reasoning-token cost without accuracy gains.

### 3.2 Task × Tier Mapping & Benchmark Justification

| Task Type | `Frontier` Tier | `Strong Mid-Tier` | `Fast / Economy` Tier | Recommended Default Tier & Benchmark Justification |
| :--- | :--- | :--- | :--- | :--- |
| **`chat`** | `gemini-4-carbon`, `claude-opus-5-5`, `gpt-6-astra` | `claude-sonnet-5-5`, `gpt-6-1-sol`, `gemini-4-hydrogen`, `llama-4-maverick` | `gpt-6-luna`, `claude-haiku-5-5`, `mistral-small-4`, `llama-4-scout` | **Default: `Strong Mid-Tier` (or `Fast/Economy` for support/FAQ).** Arena AI Text Leaderboard shows mid-tier models (`Sonnet 5.5`, `Sol`) satisfy >95% of conversational turns at 5× lower cost and lower TTFT. Reserve `Frontier` only for executive/expert advisory chat. |
| **`classification/extraction`** | *(Overkill — avoid unless multi-hop legal/medical reasoning)* | `mistral-large-3`, `gpt-6-1-sol`, `claude-sonnet-5-5` | `gpt-6-luna`, `claude-haiku-5-5`, `deepseek-flash`, `mistral-small-4`, `llama-4-scout` | **Default: `Fast/Economy`.** Structured JSON extraction, sentiment, and entity tagging are bounded tasks where MMLU-Pro/schema-adherence plateaus early. Moving from `GPT-6 Astra` ($10/$50) to `GPT-6 Luna` ($0.10/$0.50) or `Haiku 5.5` ($0.10/$0.50) cuts spend by **99%** with negligible F1 loss. |
| **`summarisation`** | *(Overkill — avoid unless dense scientific synthesis)* | `gemini-4-hydrogen`, `mistral-large-3`, `claude-sonnet-5-5` | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3-5-flash-lite`, `llama-4-scout` | **Default: `Fast/Economy` (or `Strong Mid-Tier` for >100K-token multi-doc synthesis).** `Llama 4 Scout` (1M–10M context) and `Gemini 3.5 Flash-Lite` handle long-context summarization with 0.05×–0.10× cache reads and no reasoning-token bloat. |
| **`code generation`** | `claude-opus-5-5`, `gpt-6-astra`, `deepseek-v4-pro` | `claude-sonnet-5-5`, `gpt-6-1-sol`, `llama-4-maverick`, `mistral-large-3` | `deepseek-flash`, `gpt-6-luna`, `claude-haiku-5-5` | **Default: `Strong Mid-Tier` for daily dev; `Frontier` for complex refactors/architecture.** Backed by SWE-bench Verified (~77–95% range) and LiveCodeBench (~87–93% for DeepSeek V4 Pro). `Sonnet 5.5` matches `Opus 5.5` on many Terminal-Bench runs at half the price ($2/$10 vs $4/$20). `Fast/Economy` is restricted to autocomplete/boilerplate. |
| **`RAG/Q&A`** | `gemini-4-carbon`, `claude-opus-5-5`, `deepseek-v4-pro` | `gemini-4-hydrogen`, `claude-sonnet-5-5`, `gpt-6-1-sol`, `mistral-large-3` | `gpt-6-luna`, `claude-haiku-5-5`, `deepseek-flash`, `llama-4-scout` | **Default: `Strong Mid-Tier` (or `Fast/Economy` for simple grounded retrieval).** When context is already retrieved, grounding faithfulness depends more on instruction-following than PhD-level GPQA Diamond reasoning. Reserve `Frontier` for `quality_need = high` (e.g., medical/financial/legal synthesis). |
| **`agentic/multi-step`** | `claude-fable-5-1`, `claude-opus-5-5`, `gpt-6-astra`, `gemini-4-carbon` | `claude-sonnet-5-5`, `gpt-6-1-sol`, `gemini-4-neon`, `deepseek-v4-pro` | `claude-haiku-5-5` *(subagents only)*, `gpt-6-luna` *(leaf tool calls only)* | **Default: `Frontier` (orchestrator) + `Strong Mid-Tier` / `Fast/Economy` (subagents).** Terminal-Bench (Opus 5.5 ~66%, Sonnet 5.5 ~64–70%, Haiku 5.5 ~40%) and GDPval-AA (Opus 1846 Elo, Sonnet 1844 Elo) prove that multi-step tool-use degrades sharply in `Fast/Economy` for planning, making `Frontier`/`Strong Mid-Tier` mandatory for the primary loop. |

### 3.3 Deterministic Quality-Floor Guardrails (Used by the Cost Engine)
When the user specifies a `quality_need` (`economy`, `balanced`, `frontier`), the Cost Engine computes the **minimum permitted tier** for a downgrade/routing target:

$$\text{MinTier}(\text{task\_type}, \text{quality\_need}) = \begin{cases}
\text{Frontier} & \text{if } \text{quality\_need} = \text{frontier} \land \text{task\_type} \in \{\text{code}, \text{agentic}, \text{rag\_complex}\} \\
\text{Strong Mid-Tier} & \text{if } \text{quality\_need} = \text{frontier} \land \text{task\_type} \in \{\text{chat}, \text{classification}, \text{summarisation}\} \\
\text{Strong Mid-Tier} & \text{if } \text{quality\_need} = \text{balanced} \land \text{task\_type} \in \{\text{code}, \text{agentic}, \text{rag}\} \\
\text{Fast/Economy} & \text{otherwise}
\end{cases}$$

This prevents the optimizer from ever recommending an unsafe downgrade (e.g., downgrading a `frontier` `agentic/multi-step` orchestrator to `Llama 4 Scout`), while aggressively unlocking 80–99% savings on `classification/extraction` and `summarisation`.

---

## 4. Deterministic Cost Engine: Lever Ordering & Exact Math (Zero Double-Counting)

### 4.1 Why Lever Order Is Strictly Non-Commutative
Naively summing discount percentages (e.g., `50% downgrade + 90% cache + 50% batch + 20% committed = 210%`) or applying both a 100% Model Downgrade and a Routing split to the same traffic produces impossible negative costs and double-counts savings.

Meterline's Cost Engine enforces a **strict 5-stage deterministic pipeline** where each lever operates on a **disjoint base** (model unit rates $\rightarrow$ traffic split $\rightarrow$ cached input subset $\rightarrow$ async batch subset $\rightarrow$ net invoice):

```
[Stage 0: Baseline Spend]
   │  (Current model unit rates × total input/output tokens)
   ▼
[Stage 1: Model Downgrade & Routing Allocation]
   │  Unifies Downgrade + Routing into a single convex combination ∑ α_i = 1
   │  Replaces unit prices (P_in, P_out, P_cache_read, P_cache_write) & capability flags
   ▼
[Stage 2: Long-Context Rate Resolution]
   │  If tokens_per_req > m_i.long_context_threshold, apply model's long-context rate tier
   ▼
[Stage 3: Prompt Caching (Input Tokens Only)]
   │  Applied per model m_i ONLY if supports_caching && tokens_in_per_req >= min_cache_tokens
   │  Protected by Break-Even Guard (never increases cost)
   ▼
[Stage 4: Batch Pricing (Async Share β Only)]
   │  Applied per model m_i ONLY if supports_batch && task_eligible
   │  Enforces provider Stackability Matrix (e.g., Groq Batch does NOT stack w/ Cache)
   ▼
[Stage 5: Meterline 20% Committed Capacity Discount]
      Applied LAST as a flat 0.80× multiplier on the net post-optimization bill
```

---

### 4.2 Input Parameters & Notation

For a given workload line item:
- $N$: Monthly request count
- $t_{\text{in}}, t_{\text{out}}$: Average input and output tokens per request
- $T_{\text{in}} = \frac{N \cdot t_{\text{in}}}{10^6}$, $T_{\text{out}} = \frac{N \cdot t_{\text{out}}}{10^6}$: Monthly tokens in **Millions (MTok)**
- $h \in [0, 1]$: Cacheable prefix hit ratio (fraction of input tokens matching a repeated prefix)
- $r_{\text{rw}} \ge 1$: Average cache reads per cache write (e.g., $r_{\text{rw}} = 10$ for a system prompt reused across 10 turns in TTL; $r_{\text{rw}} \to \infty$ for implicit/no-write-fee models)
- $\beta \in [0, 1]$: Batch-eligible share (fraction of requests tolerant of 24h async SLA)
- $d_{\text{ML}} = 0.20$: Meterline flat committed capacity discount rate

For any model $m$:
- $P_{\text{in}}(m), P_{\text{out}}(m)$: Standard input/output price per 1M tokens (resolved for long-context if $t_{\text{in}} > \theta_{\text{lc}}(m)$)
- $P_{\text{cr}}(m) = \mu_{\text{cr}}(m) \cdot P_{\text{in}}(m)$: Cache read price (e.g., $\mu_{\text{cr}} = 0.05$ or $0.10$)
- $P_{\text{cw}}(m) = \mu_{\text{cw}}(m) \cdot P_{\text{in}}(m)$: Cache write price (e.g., $\mu_{\text{cw}} = 1.25$ for Anthropic 5m TTL, $1.00$ if no surcharge)
- $d_{\text{batch}}(m) \in \{0, 0.50\}$: Batch discount rate
- $\text{stacks\_batch\_cache}(m) \in \{\text{true}, \text{false}\}$: Whether batch discounts stack with prompt caching

---

### 4.3 Stage-by-Stage Mathematical Formulas

#### Stage 0: Baseline Monthly Spend ($C_0$)
Assuming the user's current model $m_0$ is unoptimized (no caching, no batch, no committed discount; or if user specifies current caching/batch, computed identically via Stages 2–4 on $m_0$):

$$C_0 = T_{\text{in}} \cdot P_{\text{in}}(m_0) + T_{\text{out}} \cdot P_{\text{out}}(m_0)$$

#### Stage 1: Unified Model Downgrade & Routing Allocation
To guarantee **zero double-counting** between Model Downgrade and Routing, both levers are represented by a single **allocation vector** $\{(m_i, \alpha_i)\}_{i=1}^k$ where $\sum_{i=1}^k \alpha_i = 1$ and $\alpha_i \ge 0$:
- **Pure Model Downgrade (no routing):** $k = 1$, $m_1 = m_{\text{downgraded}}$ (respecting $\text{MinTier}$), $\alpha_1 = 1.0$.
- **Routing Enabled:** $k = 2$, splitting traffic into:
  - $\alpha_{\text{easy}}$ (e.g., `0.70`) routed to a `Fast/Economy` model $m_{\text{easy}}$
  - $\alpha_{\text{hard}} = 1 - \alpha_{\text{easy}}$ (e.g., `0.30`) routed to the target-tier model $m_{\text{hard}}$ (which may be $m_0$ or $m_{\text{downgraded}}$)
- *Why this prevents double-counting:* If both Downgrade and Routing are toggled on, the easy 70% goes to `Fast/Economy` once, and the hard 30% goes to the downgraded `Strong Mid-Tier` once. Savings from Stage 1 are:

$$\Delta C_{\text{model+route}} = C_0 - \sum_{i=1}^k \alpha_i \Big( T_{\text{in}} P_{\text{in}}(m_i) + T_{\text{out}} P_{\text{out}}(m_i) \Big)$$

#### Stage 2: Long-Context Threshold Resolution
For each leg $m_i$, before any caching or batch math:

$$\big(P_{\text{in}}(m_i), P_{\text{out}}(m_i)\big) \leftarrow \begin{cases}
\big(P_{\text{in,LC}}(m_i), P_{\text{out,LC}}(m_i)\big) & \text{if } t_{\text{in}} > \theta_{\text{lc}}(m_i) \\
\big(P_{\text{in,std}}(m_i), P_{\text{out,std}}(m_i)\big) & \text{otherwise}
\end{cases}$$

#### Stage 3: Prompt Caching (Per Leg $m_i$, Input Tokens Only)
First, check eligibility:

$$h_{\text{eff}}(m_i) = \begin{cases}
h & \text{if } \text{supports\_caching}(m_i) \land t_{\text{in}} \ge \text{min\_cache\_tokens}(m_i) \\
0 & \text{otherwise}
\end{cases}$$

Split the cached prefix fraction $h_{\text{eff}}(m_i)$ into **cache writes** ($\frac{1}{1 + r_{\text{rw}}}$) and **cache reads** ($\frac{r_{\text{rw}}}{1 + r_{\text{rw}}}$), while the uncached suffix $(1 - h_{\text{eff}}(m_i))$ pays standard $P_{\text{in}}(m_i)$:

$$P_{\text{in,cached\_avg}}(m_i) = (1 - h_{\text{eff}}) P_{\text{in}}(m_i) + h_{\text{eff}} \left( \frac{1}{1 + r_{\text{rw}}} P_{\text{cw}}(m_i) + \frac{r_{\text{rw}}}{1 + r_{\text{rw}}} P_{\text{cr}}(m_i) \right)$$

**Break-Even Guard:** If $P_{\text{in,cached\_avg}}(m_i) \ge P_{\text{in}}(m_i)$ (for example, $r_{\text{rw}} < 1$ on a $1.25\times$ write-fee model), the engine disables caching for $m_i$ and sets $P_{\text{in,eff}}(m_i) = P_{\text{in}}(m_i)$.

The sync (non-batch) cost for leg $m_i$ is:

$$C_{\text{sync}}(m_i) = \alpha_i \Big( T_{\text{in}} \cdot P_{\text{in,eff}}(m_i) + T_{\text{out}} \cdot P_{\text{out}}(m_i) \Big)$$

#### Stage 4: Batch Pricing (Per Leg $m_i$, Async Share $\beta$ Only)
Check batch eligibility:

$$\beta_{\text{eff}}(m_i) = \begin{cases}
\beta & \text{if } \text{supports\_batch}(m_i) \land \text{task\_batch\_eligible}(\text{task\_type}) \\
0 & \text{otherwise}
\end{cases}$$

Now apply the **Provider Stackability Matrix**:
- **Case A: Batch stacks with Prompt Caching** (OpenAI, Anthropic, Google Gemini, Mistral):

$$C_{\text{post\_batch}}(m_i) = (1 - \beta_{\text{eff}}) \cdot C_{\text{sync}}(m_i) + \beta_{\text{eff}} \cdot (1 - d_{\text{batch}}(m_i)) \cdot C_{\text{sync}}(m_i)$$

- **Case B: Batch does NOT stack with Prompt Caching** (e.g., Groq):  
  Batch tokens are billed at $(1 - d_{\text{batch}}(m_i))$ of **un-cached** standard rates:

$$C_{\text{post\_batch}}(m_i) = (1 - \beta_{\text{eff}}) \cdot C_{\text{sync}}(m_i) + \beta_{\text{eff}} \cdot (1 - d_{\text{batch}}(m_i)) \cdot \alpha_i \Big( T_{\text{in}} P_{\text{in}}(m_i) + T_{\text{out}} P_{\text{out}}(m_i) \Big)$$

Sum across all routing legs:

$$C_{\text{pre\_ML}} = \sum_{i=1}^k C_{\text{post\_batch}}(m_i)$$

#### Stage 5: Meterline 20% Committed Capacity Discount
Applied **once** at the very end to the net post-optimization spend:

$$C_{\text{final}} = C_{\text{pre\_ML}} \cdot (1 - d_{\text{ML}}) = 0.80 \cdot C_{\text{pre\_ML}}$$

$$\Delta C_{\text{ML}} = 0.20 \cdot C_{\text{pre\_ML}}$$

#### Conservation of Savings Identity (Audit Check)
Every dollar of savings is uniquely attributed to one stage with **zero overlap**:

$$C_0 - C_{\text{final}} = \Delta C_{\text{model+route}} + \Delta C_{\text{cache}} + \Delta C_{\text{batch}} + \Delta C_{\text{ML}}$$

---

### 4.4 Critical Edge Cases & How the Engine Handles Them

| Edge Case | What Goes Wrong in Naive Calculators | Meterline Deterministic Rule |
| :--- | :--- | :--- |
| **1. Downgrade to a model without Batch API** | Applies 50% batch discount to a model that doesn't offer Batch (e.g., DeepSeek). | Stage 4 checks `supports_batch(m_i)` on the *target* model $m_i$, not the original model $m_0$. $\beta_{\text{eff}} = 0$. |
| **2. Downgrade to Groq Llama 4 with Caching + Batch** | Multiplies 90% cache discount × 50% batch discount on Groq. | Stage 4 checks `stacks_batch_cache(m_i) == false` and prices the $\beta$ batch share off uncached $P_{\text{in}}(m_i)$. |
| **3. Input tokens below cache minimum** | Applies 90% cache discount to a 300-token prompt on OpenAI/Anthropic. | Stage 3 checks $t_{\text{in}} \ge \text{min\_cache\_tokens}(m_i)$ (1,024 tokens). Below threshold, $h_{\text{eff}} = 0$. |
| **4. Cache write surcharge exceeds read savings** | User has $r_{\text{rw}} = 0.5$ reads/write on Anthropic ($1.25\times$ write), inflating cost by 25%. | Stage 3 **Break-Even Guard** compares $P_{\text{in,cached\_avg}}$ vs $P_{\text{in}}$ and automatically disables caching if it increases cost. |
| **5. Reasoning-token inflation on simple tasks** | Compares `GPT-6 Astra` vs `GPT-6 Luna` using only visible output tokens. | For `Frontier` reasoning models on `classification`/`summarisation`, apply a configurable `reasoning_overhead_mult` (or note that avoiding reasoning models saves both unit price and hidden CoT output tokens). |
| **6. Additive discount fallacy** | Subtracts $50\% + 20\% = 70\%$ off base spend for Batch + Meterline. | Multiplicative pipeline: $(1 - 0.50) \times (1 - 0.20) = 0.40$ (60% net reduction, never 70%). |
| **7. Zero-token or zero-request inputs** | Division by zero in $r_{\text{rw}}$ or token-per-request checks. | Guard $N = 0 \implies C_0 = C_{\text{final}} = 0$; $t_{\text{in}} = 0 \implies h_{\text{eff}} = 0$. |

---

### 4.5 Worked Numerical Example (Sanity Check)

**Workload:** `classification/extraction`, $N = 10\text{M}$ requests/month, $t_{\text{in}} = 2,000$ tokens ($T_{\text{in}} = 20,000\text{ MTok}$), $t_{\text{out}} = 200$ tokens ($T_{\text{out}} = 2,000\text{ MTok}$), $h = 0.70$ cacheable system prompt ($r_{\text{rw}} = 20$), $\beta = 0.80$ batch-eligible, `quality_need = balanced`.

1. **Stage 0 (Baseline on `claude-opus-5-5`, $4/$20):**
   $$C_0 = 20,000 \times \$4.00 + 2,000 \times \$20.00 = \$80,000 + \$40,000 = \$120,000/\text{mo}$$
2. **Stage 1 (Downgrade to `claude-haiku-5-5`, $0.10/$0.50 — permitted since `classification` + `balanced` $\to$ `Fast/Economy`):**
   $$C_{\text{model}} = 20,000 \times \$0.10 + 2,000 \times \$0.50 = \$2,000 + \$1,000 = \$3,000/\text{mo}$$
   $$\Delta C_{\text{model+route}} = \$120,000 - \$3,000 = \$117,000/\text{mo}$$
3. **Stage 3 (Prompt Caching on `Haiku 5.5`: $\mu_{\text{cr}} = 0.10$, $\mu_{\text{cw}} = 1.25$, $t_{\text{in}} = 2000 \ge 1024$):**
   $$P_{\text{in,eff}} = 0.30(\$0.10) + 0.70\left(\frac{1}{21}(\$0.125) + \frac{20}{21}(\$0.01)\right) = \$0.03 + 0.70(\$0.01548) = \$0.04083/\text{MTok}$$
   $$C_{\text{sync}} = 20,000 \times \$0.04083 + 2,000 \times \$0.50 = \$816.67 + \$1,000 = \$1,816.67/\text{mo}$$
   $$\Delta C_{\text{cache}} = \$3,000 - \$1,816.67 = \$1,183.33/\text{mo}$$
4. **Stage 4 (Batch Pricing: $\beta = 0.80$, $d_{\text{batch}} = 0.50$, stacks w/ cache on Anthropic):**
   $$C_{\text{pre\_ML}} = 0.20(\$1,816.67) + 0.80 \times 0.50(\$1,816.67) = 0.60 \times \$1,816.67 = \$1,090.00/\text{mo}$$
   $$\Delta C_{\text{batch}} = \$1,816.67 - \$1,090.00 = \$726.67/\text{mo}$$
5. **Stage 5 (Meterline 20% Committed Capacity):**
   $$C_{\text{final}} = 0.80 \times \$1,090.00 = \$872.00/\text{mo}$$
   $$\Delta C_{\text{ML}} = \$1,090.00 - \$872.00 = \$218.00/\text{mo}$$
6. **Audit Check:**
   $$\$117,000 + \$1,183.33 + \$726.67 + \$218.00 = \$119,128.00 = \$120,000 - \$872.00 \quad \checkmark$$
