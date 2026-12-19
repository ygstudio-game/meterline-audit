# Architecture — Meterline Audit

**Meterline Audit** is a Next.js 15 App Router + Neon Serverless Postgres web application that audits LLM API workloads using **100% deterministic TypeScript math** and uses an LLM strictly for optional Plain-English intake pre-filling and tightly capped side-by-side prompt spot-checks.

---

## 1. System Architecture

```mermaid
flowchart LR
  U["Browser (React 19 + 60fps Sliders + CSV Import)"] -->|"POST /api/parse-workload"| P["AI Intake Parser (Gemini + Zod)"]
  U -->|"POST /api/spot-check"| S["Spot-Check Runner (Gemini / Memory-Only BYOK)"]
  U -->|"POST /api/calculate"| C["5-Stage Deterministic Cost Engine"]
  U -->|"POST /api/leads"| L["Lead Capture + Email Adapter"]
  U -->|"GET /r/[slug]"| R["Public Receipt + next/og PNG Card"]
  E["External Blog (<script src='/embed.js'>)"] -->|"iframe + postMessage"| EM["/embed Compact Calculator"]

  P -->|"checkSpendCap & recordLlmSpend"| DB[("Neon Serverless Postgres (Drizzle ORM)")]
  S -->|"checkSpendCap & recordLlmSpend"| DB
  C -->|"Insert sanitized reports row"| DB
  L -->|"Insert leads row"| DB
  L -->|"Gmail OAuth2 / SMTP / Resend"| M["Email Delivery"]
  CR["Vercel Cron (/api/cron/price-alerts)"] -->|"Re-run calculateAudit"| DB
```

---

## 2. Core Data Flow & Zero-Double-Counting Cost Engine

All cost math lives in [`src/lib/cost-engine/`](src/lib/cost-engine/index.ts) and runs both on the server (`POST /api/calculate`, `GET /api/cron/price-alerts`) and in the browser (`useAuditSimulator` for 60fps What-If sliders).

Each `WorkloadLine` passes through **5 sequential stages** where each lever operates only on the **remaining spend** from the previous stage:

1. **Stage 1 — Model Downgrade & Routing Allocation (`downgradeUsd` + `routingUsd`):**
   - Maps `(taskType, qualityRequirement)` to a minimum eligible tier (`flagship`, `mid`, `small`) in [`MODEL_TIERS.md`](MODEL_TIERS.md).
   - For `chat` and `rag_qa` with `good_enough_is_fine`, applies a conservative 50% easy-query routing split to the `small` tier.
   - Enforces a **sticky-session guardrail** (`alphaEasy = 0`) on `agentic_multi_step` so multi-turn loops never invalidate KV prompt caches mid-trajectory.
2. **Stage 2 — Long-Context Rate Resolution:**
   - Applies provider long-context multipliers (e.g., OpenAI `>272K` input/output multipliers or Claude Haiku `>100K` tier) consistently to baseline and candidate models before discounting.
3. **Stage 3 — Prompt Caching (`cachingUsd`):**
   - Applies caching discounts to **input tokens only**, gated by `avgInputTokens * repeatedPrefixPct >= minCacheTokens` (e.g. `1,024` tokens). Workloads below the threshold receive `$0.00` caching savings.
4. **Stage 4 — Batch / Off-Peak Pricing (`batchUsd`):**
   - Applies 50% Batch API or DeepSeek Off-Peak discounts to `batchablePct`, respecting `batchStacksWithCache` flags (Mistral and Groq do not stack batch discounts on cached tokens).
5. **Stage 5 — Meterline Committed Capacity (`meterlineUsd`):**
   - Applies Meterline's 20% committed-use discount **last** on the remaining bill.

**Invariant enforced by unit tests:** `downgradeUsd + routingUsd + cachingUsd + batchUsd + meterlineUsd === totalBaselineMonthlyUsd - totalFinalMonthlyUsd`.

---

## 3. Database Schema & PII Isolation (`src/db/schema.ts`)

| Table | Purpose | PII Handling |
| :--- | :--- | :--- |
| `reports` | Stores `slug`, `inputJson`, `resultJson`, `totalBaselineUsd`, `totalOptimizedUsd`, `efficiencyGrade`. | **Zero PII:** `email`, `company`, `role`, and `ipHash` are never written here. |
| `leads` | Stores `reportId` (FK), `email`, `company`, `role`, `monthlySpendBand`, `leadType` (`report_save` \| `price_alert`), `emailStatus`. | Never queried by `/r/[slug]` or `/r/[slug]/opengraph-image`. |
| `rate_limits` | Atomic `ON CONFLICT` per-IP sliding counters (`key`, `count`, `resetAt`). | Uses salted SHA-256 `ipHash`, never raw IP addresses. |
| `llm_usage_daily` | Daily UTC token & USD spend tracking (`dateUtc`, `totalRequests`, `estimatedSpendUsd`). | Enforces `$4.50/day` soft circuit breaker (`<= $5.00/day` hard cap). |

---

## 4. Cost, Abuse & Security Controls

1. **AI Intake Isolation (`POST /api/parse-workload`):**
   - Prompt length capped at `10..1500` chars; `normalizeLlmExtraction()` + `ParsedWorkloadResponseSchema` (Zod) validates every field before returning to the UI.
   - Any failure (`ENABLE_AI_INTAKE=false`, `429`, `$4.50/day` cap reached, timeout, or invalid JSON) returns `{ fallback: true }` so the deterministic form remains 100% usable.
   - Aborted/malformed LLM calls log worst-case estimated token spend to `llm_usage_daily` so attackers cannot bypass the `$5.00/day` ceiling.
2. **Live Spot-Check Guardrails (`POST /api/spot-check`):**
   - Capped at `600` chars, `512` max output tokens, `2 req/min` and `5 req/day` per IP, sharing the `$4.50/day` Neon spend cap.
   - Optional BYOK keys stay in React state memory only and are never persisted or logged.
3. **Embed Isolation (`/embed` + `public/embed.js`):**
   - `next.config.ts` scopes `Content-Security-Policy: frame-ancestors *` strictly to `/embed`, and `embed.js` validates `event.origin` before applying `ResizeObserver` height updates.

---

## 5. Key Engineering Trade-Offs

- **Neon Serverless HTTP (`drizzle-orm/neon-http`) over TCP pooling:** Avoids cold-start connection exhaustion on Vercel Serverless Functions in exchange for single-statement HTTP queries (ideal for independent rate-limit, spend-cap, and report writes).
- **Deterministic Client + Server Engine vs. Server-Only Math:** Sharing `src/lib/cost-engine` with the browser powers 60fps What-If sliders and instant preview on load, while `/api/calculate` recomputes and persists authoritative snapshots in Postgres.
- **CSV Import on Client (`csv-import.ts`) vs. Server Upload:** Parsing OpenAI and Anthropic Console CSVs in the browser avoids uploading raw usage logs to the server and requires zero backend storage for sensitive telemetry.

---

## 6. What We Would Change to Handle 10,000 Reports a Day

At `10,000` reports/day (`~7` reports/min avg, `~50+` reports/min peak), deterministic cost math (`calculateAudit`) still runs in `< 1 ms` per request, so scaling bottlenecks sit in Postgres writes, rate limiting, and LLM intake:
1. **Move IP Rate Limiting to Upstash Redis:** Replace `rate_limits` Postgres upserts with atomic Redis `INCR` + `EXPIRE` sliding windows so high-volume bursts never contend on Postgres rows.
2. **Partition or Archive `reports` & Add CDN Caching on `/r/[slug]`:** Serve immutable `/r/[slug]` pages and `opengraph-image` responses with `Cache-Control: public, s-maxage=86400` behind Vercel's edge cache, cutting repeat DB reads by `>90%`.
3. **Queue Price-Change Alerts:** Replace the single `limit(50)` sweep in `/api/cron/price-alerts` with a batched queue (e.g. Inngest / QStash) so thousands of subscribers receive alert emails within provider rate limits.
4. **Separate LLM Budget Pool / Caching:** Hash normalized plain-English intake prompts in Redis (short TTL, zero PII) to avoid duplicate LLM calls on repeated example queries, and scale the daily spend cap with revenue.
