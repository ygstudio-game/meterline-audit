# Launch Post & X Thread — Meterline Audit

## 1. Technical Launch Blog Post (Show HN / Dev.to)

**Title:** Show HN: Meterline Audit – A deterministic 5-stage LLM cost calculator (no double-counting)

Most LLM cost calculators make one of two mistakes: either they multiply raw token counts by list prices and stop there, or they add up every discount in isolation (claiming 90% prompt caching *plus* 50% batching *plus* a model downgrade *plus* committed capacity) and end up with impossible savings over 100%.

We built **Meterline Audit** to fix that. You can describe your workload in plain English, upload an OpenAI or Anthropic usage CSV, or edit each job directly, and get an itemized savings receipt in under 30 seconds using **100% deterministic TypeScript math**.

### How the 5-Stage Zero-Double-Counting Engine Works

Every dollar saved is calculated sequentially against the remaining spend from the previous stage, so the waterfall deltas always sum to `Current Spend - Optimized Spend`:

1. **Model Downgrade & Smart Routing:** Maps each `(task_type, quality_bar)` to verified Dec 2026 model tiers across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq. For chat and RAG workloads with `"Good enough is fine"`, we apply a conservative 50% easy-query routing split (grounded in `lm-sys/RouteLLM` findings) while keeping `agentic_multi_step` sessions sticky to avoid KV cache-switching penalties.
2. **Long-Context Rate Resolution:** Applies provider long-context multipliers (such as OpenAI `>272K` or Claude Haiku `>100K` tiers) to the baseline before calculating savings.
3. **Prompt Caching (Input Only + Break-Even Guard):** Checks whether `avgInputTokens × repeatedPrefixPct >= minCacheTokens` (e.g. `1,024` tokens). If a system prompt is too short to qualify for caching, the engine reports `$0.00` instead of inventing fake savings.
4. **Batch / Off-Peak Pricing (Stackability-Aware):** Applies 50% Batch or DeepSeek Off-Peak discounts only to non-urgent traffic, and respects provider rules where Mistral and Groq do not stack batching on top of cached tokens.
5. **Meterline Committed Capacity (-20%):** Applied last on the remaining optimized bill.

### Built for Engineers to Verify, Not Guess

- **Live What-If Simulator:** Drag the Repeated Prefix or Batchable sliders and watch the waterfall recalculate at 60fps in the browser.
- **Copy-Paste Fix Snippet:** Generates the exact OpenAI, Anthropic, or Gemini code change for your #1 savings lever.
- **Usage CSV Import:** Drop in an OpenAI (`num_model_requests`, `input_cached_tokens`) or Anthropic Console (`usage_input_tokens_no_cache`, `usage_input_tokens_cache_read`) CSV to populate your stack without typing.
- **PII-Free Shareable Receipts:** Every saved audit gets a `/r/[slug]` receipt and `1200×630` OpenGraph card with email and company details stripped.

Try it free with no login required, or drop `<script src="https://meterline-audit.vercel.app/embed.js"></script>` into your engineering blog.

---

## 2. X / Twitter Launch Thread (6 Posts)

**1/6**
Most LLM cost calculators lie to you by double-counting discounts (90% caching + 50% batching + downgrade = "110% off").

We built **Meterline Audit**: a free, deterministic 5-stage LLM spend analyzer across 6 providers. No login required.

**2/6**
Describe your stack in plain English, upload your OpenAI or Anthropic usage CSV, or tune the sliders yourself.

An LLM only pre-fills the form (with `Inferred` badges for review). Every dollar calculation is 100% deterministic TypeScript.

**3/6**
Why sequential math matters:
1. Downgrade & 50% easy-query routing
2. Long-context rate tiers
3. Prompt caching (only if prefix ≥ 1,024 tokens)
4. Batch / Off-Peak (respects Mistral & Groq non-stacking rules)
5. Meterline 20% committed capacity

Zero double-counting.

**4/6**
You also get:
- An A–F API Efficiency Grade
- The #1 copy-paste code fix for your biggest leak
- A side-by-side Live Prompt Spot-Check (tightly capped)
- A PII-free `/r/[slug]` receipt you can drop into Slack

**5/6**
Writing an AI engineering post? Drop our 1-line `<script>` tag into your article to embed an auto-resizing LLM cost calculator right inside your blog.

**6/6**
Run a 30-second audit on your own stack here: https://meterline-audit.vercel.app

Feedback from teams spending $1k–$50k/mo on LLM APIs is super welcome.

