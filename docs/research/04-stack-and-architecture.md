# Meterline LLM Cost Optimizer — Stack & Infrastructure Architecture

> **Role:** Technical & Infra Architect  
> **Target Timeline:** 6-Day Build  
> **Primary Constraints:** \$0/free-tier hosting & infra, hard ≤\$5/day LLM spend cap, Lighthouse Mobile (≥85 Performance, ≥90 Accessibility, ≥90 Best Practices), real backend + transactional email, public shareable report URLs with dynamic OG cards (zero PII), and green CI with ≥8 automated tests.

---

## 1. Executive Summary & Recommended Stack

For a 6-day build under strict free-tier, Lighthouse, and reliability constraints, the **#1 recommended stack** is:

| Layer | Recommended Choice | Free-Tier Quota / Cost | Why It Wins for a 6-Day Build |
| :--- | :--- | :--- | :--- |
| **Framework & Hosting** | **Next.js 15 (App Router) + TypeScript** on **Vercel Hobby** | 100 GB bandwidth, 1M CDN reqs, 1M function invocations, 4 CPU-hrs/mo (\$0) | Zero-config `next/og` dynamic social cards, React Server Components (minimal client JS for high mobile Lighthouse), instant preview URLs. |
| **UI & Styling** | **Tailwind CSS + shadcn/ui (Radix)** | \$0 (OSS) | Accessible-by-default primitives (keyboard nav, ARIA, focus rings) + purged CSS for ≥90 Accessibility and fast FCP/LCP. |
| **Database & ORM** | **Neon Serverless Postgres** + **Drizzle ORM** | 1 GB storage, 100 CU-hrs/mo, scales to zero after 5 min (\$0, no card) | **Never auto-pauses for 7 days** (unlike Supabase Free). HTTP driver (`@neondatabase/serverless`) avoids connection-pool exhaustion in serverless functions. |
| **Transactional Email** | **Resend** (`resend` SDK + React Email) | 3,000 emails/mo, 100 emails/day (\$0) | 10-line integration, reliable deliverability, built-in daily/monthly quota protection. |
| **Plain-English Intake LLM** | **OpenAI `gpt-4.1-nano`** (primary) or **Google Gemini 2.5 Flash-Lite** (zero-cost alternative) + **Zod** | `gpt-4.1-nano`: \$0.10/1M in, \$0.40/1M out<br>Gemini 2.5 Flash-Lite: 15 RPM / 1,000 RPD (\$0) | Native structured JSON schema + Zod validation; ultra-low latency (<800ms); pennies per thousand parses; deterministic fallback if capped. |
| **Rate Limiting & Spend Cap** | **Neon Postgres atomic counters** (zero extra vendor) | Included in Neon Free (\$0) | Eliminates managing a separate Redis instance while providing atomic per-IP rate limits and a hard ≤\$5/day global LLM ledger. |
| **Testing & CI** | **Vitest** + **Playwright (`@axe-core/playwright`)** + **GitHub Actions** | GitHub Actions public repo (\$0) | Fast unit tests for the deterministic cost engine & Zod schemas, automated a11y + E2E smoke checks, and Lighthouse CI verification. |

---

## 2. Requirements & Constraints Mapping

From the assignment specification:
1. **Workload Input:** Manual form covering ≥6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, hosted open-weight e.g. Llama) across flagship, mid-tier, and small tiers; requests, input/output tokens, task types, quality needs, caching/batch flags.
2. **Plain-English Intake (AI):** Natural-language textarea → LLM → strict schema validation → pre-fills form/calculates, with **graceful manual fallback** and **AI strictly excluded from math**.
3. **Deterministic Cost Engine:** Pure TypeScript module calculating current vs. optimized spend (model downgrades, prompt caching, batch pricing, routing, and Meterline's flat **20% committed capacity discount**).
4. **Results Page:** Headline numbers, per-line breakdowns, top-3 options comparison, charts, targeted CTAs.
5. **Lead Capture & Abuse Protection:** Real backend persistence, transactional email with report link, per-IP rate limiting, max input length, hard ≤\$5/day LLM spend cap.
6. **Shareable Result URL:** Public `/r/[slug]` route with dynamic Open Graph preview image stripping all private user details (no email, company, or IP exposed).
7. **Engineering & CI:** `.github/workflows/ci.yml` + `TESTS.md` (≥8 automated tests) + strict root docs.

---

## 3. Stack Comparison & Trade-Offs

### Option A (Recommended): Next.js 15 (Vercel Hobby) + Neon Postgres + Resend + `gpt-4.1-nano`
* **Pros:**
  * `next/og` (`ImageResponse`) works out of the box on Vercel Edge/Node without custom WASM/font bundling headaches.
  * Neon scales to zero after 5 minutes and wakes in ~300–500ms—**no 7-day inactivity pause** that could break a reviewer's live-link check days after submission.
  * Server Components keep landing-page JS payload tiny (<70 KB gzipped), making Lighthouse Mobile ≥85 Performance straightforward.
  * Single TypeScript codebase (`app/`, `lib/cost-engine/`, `db/schema.ts`) shared across UI, API routes, and Vitest.
* **Cons:**
  * Vercel Hobby is non-commercial (fine for an intern hiring assignment; note in `ARCHITECTURE.md` that production Meterline would move to Vercel Pro \$20/mo).
  * 4 CPU-hours/month on Hobby—mitigated by keeping cost math fast (<2ms) and caching `/r/[slug]` pages.

### Option B: Next.js (OpenNext) on Cloudflare Pages/Workers + Cloudflare D1 + Resend + Groq (`llama-3.1-8b-instant`)
* **Pros:**
  * Cloudflare D1 free tier is generous (5M row reads/day, 100k writes/day, 500 MB/db) with zero cold starts.
  * Unlimited bandwidth on Cloudflare Pages.
* **Cons:**
  * Deploying Next.js App Router + `next/og` + Node-only SDKs on Cloudflare Workers via `@opennextjs/cloudflare` adds build/bundling friction (edge runtime polyfills, `resvg.wasm` size limits) that can burn 1–2 days of a 6-day sprint.
  * D1 bills quotas by *rows scanned*; an unindexed query can accidentally exhaust daily reads.

### Option C: SvelteKit on Vercel + Supabase Postgres + Postmark/AWS SES + `gpt-4o-mini`
* **Pros:**
  * SvelteKit produces very small client bundles (great for Lighthouse).
  * Supabase includes built-in Auth/Storage if needed later.
* **Cons:**
  * **Supabase Free Tier pauses projects after 7 days of low DB activity**—a major reliability risk for async grading unless you set up an external cron pinger.
  * Postmark requires domain/account approval before sending to arbitrary recipients, and AWS SES starts in Sandbox mode (requires support ticket to exit). Resend works immediately.
  * Smaller component ecosystem than React + `shadcn/ui` for rapid 6-day UI delivery.

**Verdict:** **Option A** maximizes delivery speed, eliminates the Supabase 7-day pause risk, avoids Cloudflare/OpenNext bundling friction, and gives first-class `next/og` + `shadcn/ui` + Resend ergonomics.

---

## 4. Component-by-Component Architecture

### 4.1 High-Level System Diagram

```
[Browser / Mobile]
   │
   ├── GET /                    ──▶ Next.js RSC (Static/Edge, ~0 client JS for hero)
   ├── POST /api/parse-workload ──▶ Zod Input Check (≤1500 chars)
   │                                  └─▶ Neon: IP Rate Limit + Daily $5 Cap Check
   │                                        ├─ OK  ─▶ OpenAI gpt-4.1-nano / Gemini 2.5 Flash-Lite
   │                                        │          └─▶ Zod Output Validation ─▶ WorkloadInput JSON
   │                                        └─ CAP ─▶ HTTP 429 + Fallback Flag ─▶ Manual Form
   │
   ├── POST /api/calculate      ──▶ Deterministic TS Cost Engine (pure functions, 0 AI)
   │                                  └─▶ Neon: INSERT `reports` (public `slug`, NO PII)
   │
   ├── POST /api/leads          ──▶ Neon: IP Rate Limit ─▶ INSERT `leads` (private)
   │                                  └─▶ Resend API: Send `/r/[slug]` link to user email
   │
   ├── GET /r/[slug]            ──▶ Next.js RSC reads `reports` ONLY (zero PII)
   └── GET /r/[slug]/opengraph-image ──▶ `next/og` ImageResponse (1200×630 PNG, edge-cached)
```

### 4.2 Database Schema (Neon Postgres + Drizzle ORM)

Using `@neondatabase/serverless` (HTTP mode) with Drizzle ORM keeps cold starts low and avoids TCP pool exhaustion:

1. **`reports` (Public, PII-Free)**
   * `id` (`uuid`, PK)
   * `slug` (`varchar(12)`, unique, indexed — e.g., `nanoid(10)`)
   * `workload_input` (`jsonb`, sanitized `WorkloadInput`)
   * `cost_summary` (`jsonb`, deterministic engine output: current monthly, optimized monthly, annual savings, top 3 recommendations)
   * `created_at` (`timestamp`, default `now()`)
2. **`leads` (Private, Never Exposed on `/r/[slug]`)**
   * `id` (`uuid`, PK)
   * `report_id` (`uuid`, FK → `reports.id`)
   * `email` (`text`, not null)
   * `name` (`text`, nullable)
   * `company` (`text`, nullable)
   * `email_status` (`varchar(20)` — `'sent' | 'failed' | 'rate_limited'`)
   * `created_at` (`timestamp`, default `now()`)
3. **`llm_usage_daily` (Global Spend Cap Ledger)**
   * `date_utc` (`date`, PK — `CURRENT_DATE`)
   * `request_count` (`integer`, default `0`)
   * `tokens_in` (`integer`, default `0`)
   * `tokens_out` (`integer`, default `0`)
   * `estimated_cost_usd` (`numeric(10, 6)`, default `0`)
4. **`rate_limits` (Per-IP Sliding/Fixed Window)**
   * `key` (`varchar(128)`, PK — e.g., `parse:<sha256(ip)>:<15m_bucket>`)
   * `count` (`integer`, default `1`)
   * `expires_at` (`timestamp`, indexed for periodic cleanup)

> **Privacy Note:** Hash client IPs with a server-side salt (`SHA-256(ip + RATE_LIMIT_SALT)`) before storing in `rate_limits` so no raw IP addresses are persisted.

### 4.3 Plain-English Intake LLM & Structured Output

* **Primary Model:** **OpenAI `gpt-4.1-nano`** (\$0.10 / 1M input tokens, \$0.40 / 1M output tokens).
  * *Why:* Supports strict `zodResponseFormat` (JSON Schema enforcement at token-sampling level), sub-second latency, and ~\$0.0002 per parse (meaning **\$5.00 buys ~25,000 parses**).
* **Zero-Cost Alternative:** **Google Gemini 2.5 Flash-Lite** (15 RPM / 1,000 RPD free in Google AI Studio; \$0.10/1M input on paid tier) with `responseMimeType: "application/json"` + `responseSchema` + Zod `.safeParse()`.
* **Strict Separation of Concerns:**
  * The LLM **only** extracts structured `WorkloadInput` fields (provider, model tier/id, monthly requests, avg input/output tokens, task type, caching/batch eligibility, quality sensitivity).
  * All pricing lookups, downgrade matching, caching/batch discounts, routing splits, and Meterline's 20% committed capacity discount run in `src/lib/cost-engine/` (pure, deterministic TypeScript).
* **Graceful Fallback:** If the LLM API times out (>6s), returns invalid JSON, or the daily spend cap is reached, `/api/parse-workload` returns `{ fallback: true, partialInput, reason }` and the UI smoothly transitions the user to the pre-populated manual form with a clear non-blocking notice.

### 4.4 Dynamic OG Image Generation (`next/og`)

* Implement `src/app/r/[slug]/opengraph-image.tsx` using `ImageResponse` from `next/og`.
* Reads **only** `reports.cost_summary` by `slug` (never joins `leads`).
* Renders a crisp 1200×630 card showing:
  * Meterline branding
  * Current Monthly Spend vs. Optimized Monthly Spend
  * Annual Savings badge (e.g., `"Save $14,400 / yr (-62%)"`)
  * Top recommended model/lever
* Set `export const revalidate = 86400;` (or immutable cache headers) since a saved report snapshot is immutable.

---

## 5. Abuse-Protection & Hard ≤\$5/Day Spend Cap Architecture

A 4-layer defense prevents runaway LLM bills, email spam, and DB abuse:

1. **Layer 1 — Input Bounds & Sanitization (Zero Cost):**
   * Enforce `MAX_INPUT_CHARS = 1500` (~375 tokens) and `MIN_INPUT_CHARS = 10` in both client UI and Zod API schema.
   * Reject oversized payloads with HTTP `400` before any DB or LLM call.
   * Cap `max_output_tokens = 450` on the LLM request so a prompt-injection attempt cannot force long completions.
2. **Layer 2 — Per-IP Rate Limiting (Atomic Postgres):**
   * Derive client IP from `x-forwarded-for` (first hop on Vercel) and hash with `RATE_LIMIT_SALT`.
   * **AI Parse (`/api/parse-workload`):** Max **5 requests / 15 minutes** and **20 requests / day** per IP.
   * **Lead Capture (`/api/leads`):** Max **5 submissions / hour** per IP (protects Resend's 100/day free cap).
   * Atomic single-query upsert in Neon:
     ```sql
     INSERT INTO rate_limits (key, count, expires_at)
     VALUES ($1, 1, $2)
     ON CONFLICT (key) DO UPDATE
     SET count = CASE WHEN rate_limits.expires_at < NOW() THEN 1 ELSE rate_limits.count + 1 END,
         expires_at = CASE WHEN rate_limits.expires_at < NOW() THEN $2 ELSE rate_limits.expires_at END
     RETURNING count;
     ```
3. **Layer 3 — Hard ≤\$5.00/Day Global LLM Spend Cap:**
   * **Pre-flight Gate:** Before calling the LLM, query `llm_usage_daily` for `CURRENT_DATE` (UTC).
   * **Safety Margin:** Hard-stop at **`$4.50/day`** (leaving a \$0.50 buffer for in-flight concurrent requests) OR **`2,000` requests/day**, whichever hits first.
   * **Post-flight Accounting:** Atomically increment `request_count`, `tokens_in`, `tokens_out`, and `estimated_cost_usd` using actual token usage from the provider response (or worst-case estimate if usage metadata is absent).
   * **Provider Defense-in-Depth:** Set a \$5/day or \$15/month hard usage limit directly in the OpenAI / Google Cloud billing dashboard.
4. **Layer 4 — Email Quota Guard:**
   * Track daily `leads` email sends; if Resend returns `429` or daily sends ≥ 95, still save the report and return the shareable `/r/[slug]` URL directly in the UI so the user is never blocked.

---

## 6. Lighthouse Mobile Strategy (≥85 Perf / ≥90 A11y / ≥90 Best Practices)

| Category | Target | Concrete Engineering Tactics |
| :--- | :--- | :--- |
| **Performance** | **≥ 85** | • **RSC-First Architecture:** Keep hero, pricing methodology, and `/r/[slug]` summary as React Server Components (minimal client hydration).<br>• **Zero Heavy Chart Bloat on Initial Load:** Use lightweight inline SVG / CSS bar visualizations for the savings breakdown, or `next/dynamic(..., { ssr: false })` if using Recharts only on the results view.<br>• **Fonts:** `next/font/google` (`Inter` / `JetBrains Mono`) with `display: 'swap'` and Latin subsetting.<br>• **Zero CLS:** Reserve explicit heights for form panels, skeleton loaders, and chart containers. |
| **Accessibility** | **≥ 90** | • **Radix / shadcn/ui:** Full keyboard navigation, focus-visible rings, and ARIA attributes on selects, tabs, and sliders.<br>• **Form Hygiene:** Explicit `<label htmlFor>` on every input, `aria-describedby` for validation errors, `aria-live="polite"` for AI-parse & calculation announcements.<br>• **Contrast:** Enforce WCAG AA (≥4.5:1 text, ≥3:1 UI borders) across light/dark surfaces. |
| **Best Practices** | **≥ 90** | • **Security Headers** in `next.config.ts`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`.<br>• **Clean Console:** Zero unhandled promise rejections or hydration mismatches.<br>• **HTTPS & Modern Formats:** WebP/SVG assets, proper `robots.txt` & `sitemap.xml`. |

---

## 7. Testing & CI/CD Pipeline

### Automated Test Suite (`TESTS.md` — Target ≥12 Tests, Exceeding ≥8 Requirement)
1. **Vitest Unit Tests (`tests/cost-engine.test.ts`):**
   * Baseline per-token math across all 6 providers (OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Llama).
   * Prompt caching discount calculation (cache hit ratio applied to input tokens).
   * Batch API 50% discount eligibility & calculation.
   * Model downgrade & routing split math (flagship → mid/small tier by quality sensitivity).
   * Meterline flat 20% committed capacity discount stacking order.
   * Edge cases: 0 requests, 0 output tokens, unknown model fallback error.
2. **Vitest Schema & Abuse Tests (`tests/intake-and-guards.test.ts`):**
   * Zod `WorkloadInput` validation (valid payload, missing fields, negative tokens rejected).
   * Input length guard (>1,500 chars rejected).
   * Daily spend cap gate (blocks LLM call when `estimated_cost_usd >= 4.50` and returns fallback signal).
   * Public report serializer strips all PII (`email`, `name`, `company`, `ipHash`).
3. **Playwright + Axe E2E Tests (`tests/e2e/smoke.spec.ts`):**
   * Manual form submission → deterministic results rendered → shareable `/r/[slug]` loads without PII.
   * `@axe-core/playwright` scan on `/` and `/r/[slug]` asserting 0 critical/serious WCAG violations.

### GitHub Actions (`.github/workflows/ci.yml`)
Triggered on every `push` and `pull_request` to `main`:
1. `npm ci`
2. `npm run lint` (ESLint)
3. `npm run typecheck` (`tsc --noEmit`)
4. `npm run test` (`vitest run`)
5. `npm run build` (`next build` — verifies RSC, types, and `next/og` compilation)
6. Playwright smoke + axe check against `npm run start` (with mocked/test DB or SQLite/Neon branch)

---

## 8. 6-Day Build Execution Sequence

* **Day 1:** Initialize Next.js 15 + TypeScript + Tailwind + shadcn/ui + Drizzle + Neon Postgres; set up `.github/workflows/ci.yml` and Vitest.
* **Day 2:** Implement deterministic Cost Engine (`src/lib/cost-engine/`) + pricing dataset (`PRICING_SOURCES.md`, `MODEL_TIERS.md`) + 8+ Vitest unit tests.
* **Day 3:** Build manual workload form UI + results page + lightweight SVG/bar charts + `/api/calculate` saving PII-free `reports`.
* **Day 4:** Add Plain-English Intake (`/api/parse-workload`) with `gpt-4.1-nano`/Gemini + Zod + per-IP rate limiting + hard ≤\$5/day spend cap + manual fallback.
* **Day 5:** Build `/r/[slug]` public shareable page + `next/og` dynamic social card + Lead Capture (`/api/leads`) + Resend transactional email.
* **Day 6:** Playwright + axe E2E tests, mobile Lighthouse audit & tuning (≥85/90/90), finalize all required root Markdown docs (`ARCHITECTURE.md`, `TESTS.md`, `BUILD_LOG.md`, `RETRO.md`, etc.).
