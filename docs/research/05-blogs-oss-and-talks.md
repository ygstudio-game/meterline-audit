# Engineering Blogs, Open-Source Projects & Production Talks (LLM Cost Optimization)

**Collected:** 2026-12-15

---

## 1. Open-Source GitHub Projects to Learn From

1. **`suyashpradhan/llm-cost-calculator`**
   * **Stack:** Next.js + `js-tiktoken` (100% client-side).
   * **What it does well:** Quantifies production variables beyond raw token counts—specifically prompt caching, context compaction, batching discounts, and multi-turn agent context taxes.
   * **Lesson for us:** Great reference for client-side instant responsiveness, though it lacks Plain-English AI intake, lead capture, shareable OG report cards, and Meterline's GTM/committed-capacity layer.

2. **`AgentOps-AI/tokencost`**
   * **What it does well:** Standardized USD cost calculation across hundreds of LLMs with automated pricing JSON tracking.
   * **Lesson for us:** Keep our model catalog in a clean, typed, versioned JSON/TS table (`PRICING_SOURCES.md` → `models.ts`) so every price is auditable and testable.

3. **`BerriAI/litellm`**
   * **What it does well:** Industry-standard proxy & spend attribution (`model_prices_and_context_window.json`), tracking spend per key/user/team and forecasting daily/monthly scale.

4. **`lm-sys/routellm`**
   * **What it does well:** LMSYS open-source framework using matrix factorization / BERT / causal classifiers to route easy prompts to small open-weight models (Llama/Mistral) and hard prompts to frontier models.
   * **Lesson for us:** Strong real-world citation for our **Routing lever** (justifying why ~50–65% of mixed/chat/RAG traffic can safely route to a smaller model without quality loss).

---

## 2. Production Engineering Blogs & YouTube Talk Insights

Across mid-2026 engineering case studies and AI Engineer / production LLM YouTube talks, three **non-obvious production truths** emerged that generic calculators completely miss:

### Insight A: The "Cache-Switching Penalty" (Flapping)
* **What happens in production:** Naive routers that flip-flop between model families mid-conversation destroy provider KV caches. Because each model family maintains separate cache state, switching triggers repeated cache-write fees (`1.25×–2.5×`) that erase routing savings.
* **How production teams solve it:** Route only at **natural seams** (session start, single-turn extraction/classification, or subagent/leaf calls). Keep multi-turn agentic/chat loops sticky on one model and optimize with **Prompt Caching** first.
* **How we use this:** Build a smart warning/guardrail into our Cost Engine & UI—for `agentic/multi-step` or heavy-prefix `chat`, prioritize **Prompt Caching** before aggressive cross-provider routing, and explain why in the 1-sentence recommendation!

### Insight B: Strict Prompt Ordering ("Static Top, Dynamic Bottom")
* **What happens in production:** Teams put timestamps, user IDs, or dynamic RAG chunks at the top of system prompts, breaking prefix hashes (dropping cache hit rates to <10%).
* **How production teams solve it:** Place static system instructions + tool schemas at the top with explicit `cache_control` breakpoints, and volatile user/session data at the bottom (pushing cache hit rates to **80%+**).
* **How we use this:** Our **10-line Copy-Paste Fix Snippet** should show this exact static-top/dynamic-bottom `cache_control` pattern when Prompt Caching is the top lever.

### Insight C: Cost-Per-Successful-Outcome (CPSO) > Sticker Price
* **What happens in production:** Routing 100% of complex coding/security tasks to a tiny model that fails 15% of the time and triggers retries or human escalation costs *more* than using a mid-tier or frontier model.
* **How we use this:** Never recommend downgrading below the user's `quality_requirement` (`must stay frontier`, `good enough is fine`, `cheapest that works`), and explicitly show quality-tier trade-offs in the Top-3 Model Comparison table.

---

## 3. Recommended Study / Reference Checklist
* **Repos to inspect for data-structure inspiration:** `suyashpradhan/llm-cost-calculator`, `BerriAI/litellm` (pricing JSON schema), `lm-sys/routellm` (routing split benchmarks).
* **Concepts to highlight in `ARCHITECTURE.md` & `MODEL_TIERS.md`:**
  1. Cache-switching penalty (sticky multi-turn vs. seam routing).
  2. Static-prefix ordering for KV cache hit rates.
  3. CPSO (why we respect quality tiers instead of blindly picking the cheapest $/1M token model).

