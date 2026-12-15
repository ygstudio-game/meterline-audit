# Meterline Audit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy **Meterline Audit**, a free, public, Product-Hunt-ready LLM Cost Optimizer web app with deterministic 5-stage math, Plain-English AI intake, Neon Postgres persistence, transactional email delivery, shareable `/r/[slug]` reports with dynamic `next/og` cards, and all 14 required root Markdown deliverables within a 6-day window.

**Architecture:** Next.js 15 (App Router, TypeScript) on Vercel Hobby with a pure, framework-free `src/lib/cost-engine/` module shared between server routes and 60fps client-side sensitivity sliders. Neon Serverless Postgres (Drizzle ORM) stores sanitized public `reports`, PII-isolated `leads`, hashed-IP `rate_limits`, and atomic UTC `llm_usage_daily` spend-cap records.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, shadcn/ui (Radix), Zod, Neon Postgres (`@neondatabase/serverless`), Drizzle ORM, Nodemailer / Resend adapter, Vitest, ESLint, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-15-meterline-audit-design.md`

## Global Constraints
- **Deterministic Math Only:** LLM used *only* for Plain-English intake (`POST /api/parse-workload`); cost math is 100% deterministic TypeScript.
- **Zero Double-Counting:** Strict 5-stage order: `Downgrade+Routing → Long-Context → Prompt Caching → Batch/Off-Peak → Meterline 20%`, such that `Δdowngrade + Δrouting + Δcache + Δbatch + Δml === C0 - Cfinal` within floating-point epsilon (`1e-6`).
- **Cost & Abuse Safety:** Hard daily LLM spend cap `<= $5.00/day` (soft circuit breaker at `$4.50/day` → manual fallback), per-IP rate limits on `/api/parse-workload`, `/api/calculate`, `/api/leads`, input length `10..1500` chars, zero secrets in repo/client bundle.
- **PII Isolation:** `/r/[slug]` and `/r/[slug]/opengraph-image` query *only* `reports` (never `leads`); email and company name never appear in public responses.
- **Lighthouse Mobile Targets:** Performance `>= 85`, Accessibility `>= 90`, Best Practices `>= 90`.
- **Git & Daily Discipline:** Meaningful Conventional Commits on `>= 5` distinct calendar days, `6` daily entries in `BUILD_LOG.md`, `>= 8` automated tests in `TESTS.md`, green `.github/workflows/ci.yml` on `main`.

## Review Focus
1. **Cache prefix smaller than `minCacheTokens`:** If `t_in = 2000` and `repeatedPrefixPct = 0.20` (`400` prefix tokens < `1024`), caching must NOT activate (pinned in Task 3).
2. **Long-context baseline parity:** If `t_in > 272_000` (OpenAI) or `> 100_000` (Haiku), baseline `C0` must also use the long-context multiplier so savings aren't understated (pinned in Task 3).
3. **Aborted/timed-out LLM call bypassing spend cap:** If `parse-workload` times out or returns no `usage`, `llm_usage_daily` must record conservative worst-case cost `(maxOutputTokens * outputRate)` (pinned in Task 6).
4. **Missing or invalid `/r/[slug]` in `next/og`:** Satori must never crash on `null` DB result or CSS Grid; must return a clean fallback PNG card (pinned in Task 8).
5. **AI turned off (`ENABLE_AI_INTAKE=false` or missing key):** UI must cleanly disable AI intake without errors, and manual form + calculation must work end-to-end (pinned in Task 5 & Task 6).

---

### Task 1 (Day 1): Scaffold Next.js 15 App, Vitest, ESLint & CI Workflow
**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `eslint.config.mjs`, `.env.example`, `.github/workflows/ci.yml`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`

**Interfaces:**
- Produces: Runnable `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, `npm run build`, and green `.github/workflows/ci.yml`.

- [ ] **Step 1: Initialize Next.js 15 + TypeScript + Tailwind + shadcn/ui + Vitest**
  Scaffold Next.js 15 App Router with TypeScript and Tailwind CSS, install `zod`, `drizzle-orm`, `@neondatabase/serverless`, `lucide-react`, `nodemailer`, `resend`, and dev deps (`vitest`, `@vitejs/plugin-react`, `drizzle-kit`, `@types/nodemailer`), and create `.env.example` (never `.env` in git).
- [ ] **Step 2: Configure `vitest.config.ts` and `.github/workflows/ci.yml`**
  Configure Vitest with `@/` path alias. Create `.github/workflows/ci.yml` running `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, and `npm run build` (with dummy build-time env vars) on push/PR to `main`.
- [ ] **Step 3: Verify baseline checks pass**
  Run: `npm run lint; npx tsc --noEmit; npm run build`
  Expected: Exit code `0` for all three.
- [ ] **Step 4: Commit**
  `git add -A && git commit -m "chore: scaffold Next.js 15 app, Vitest, and CI workflow"`

---

### Task 2 (Day 1): Canonical Model Catalog, Quality Tiers & `PRICING_SOURCES.md`
**Files:**
- Create: `src/lib/cost-engine/types.ts`, `src/lib/cost-engine/models.ts`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`
- Test: `tests/cost-engine/models.test.ts`

**Interfaces:**
- Consumes: `docs/research/01-pricing-and-models.md`, `docs/research/02-quality-tiers-and-math.md`, `docs/superpowers/specs/2026-12-15-meterline-audit-design.md`
- Produces: `WorkloadLine`, `TaskType`, `QualityRequirement`, `ModelSpec`, `MODEL_CATALOG: ModelSpec[]`, `getModelById(id: string): ModelSpec | undefined`, `getEligibleModels(taskType: TaskType, qualityReq: QualityRequirement): ModelSpec[]`

- [ ] **Step 1: Write the failing catalog & tiering test**
  In `tests/cost-engine/models.test.ts`, assert:
  - `MODEL_CATALOG` covers all 6 providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `groq`) with `flagship`, `mid`, and `small` tiers.
  - `mistral-large-4` has `stacksBatchCache: false` and `mistral-small-4` has `supportsCaching: false`.
  - `getEligibleModels("code_generation", "must_stay_frontier")` excludes `small` tier models.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/cost-engine/models.test.ts`
  Expected: FAIL with module not found.
- [ ] **Step 3: Implement `types.ts` and `models.ts` with verified Dec 2026 rates & write `PRICING_SOURCES.md` + `MODEL_TIERS.md`**
  Populate exact rates, cache write/read multipliers, `minCacheTokens`, `longContextThreshold`, `supportsBatch`, `stacksBatchCache`, and `offPeakDiscount` from the fact-checked spec. Write `PRICING_SOURCES.md` (exact PDF format) and `MODEL_TIERS.md` (citing Artificial Analysis, Arena, SWE-bench, RouteLLM `arXiv:2406.18665`).
- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/cost-engine/models.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/lib/cost-engine/types.ts src/lib/cost-engine/models.ts tests/cost-engine/models.test.ts PRICING_SOURCES.md MODEL_TIERS.md && git commit -m "feat: add canonical Dec 2026 model catalog, quality tiers, and pricing sources"`

---

### Task 3 (Day 2): 5-Stage Deterministic Cost Engine & Efficiency Grade
**Files:**
- Create: `src/lib/cost-engine/calculator.ts`, `src/lib/cost-engine/snippets.ts`, `src/lib/cost-engine/index.ts`
- Test: `tests/cost-engine/calculator.test.ts`

**Interfaces:**
- Consumes: `WorkloadLine`, `ModelSpec`, `MODEL_CATALOG`, `getEligibleModels` from Task 2
- Produces: `calculateLine(line: WorkloadLine): LineAuditResult`, `calculateAudit(lines: WorkloadLine[]): AuditResult`, `generateFixSnippet(result: LineAuditResult): { title: string; language: string; code: string }`

- [ ] **Step 1: Write failing unit tests covering all 5 stages and Review Focus edge cases**
  In `tests/cost-engine/calculator.test.ts`, test:
  1. Baseline cost `C0` accuracy on standard workload.
  2. **Zero double-counting invariant:** `downgradeSaving + routingSaving + cacheSaving + batchSaving + meterlineSaving` equals `baselineCost - finalCost` within `1e-6`.
  3. **Cache minimum prefix guard:** `t_in = 2000`, `repeatedPrefixPct = 0.20` (`400 < 1024`) yields `cacheSaving === 0`.
  4. **Long-context baseline parity:** `t_in = 300_000` on OpenAI applies `2x` input / `1.5x` output to *both* `C0` and optimized path.
  5. **Provider stackability matrix:** Mistral/Groq do not stack Batch on cached input; OpenAI/Anthropic/Gemini do; DeepSeek maps `batchablePct` to 50% Off-Peak.
  6. **Agentic sticky-session rule:** `taskType = "agentic_multi_step"` sets routing `alphaEasy = 0`.
  7. **Top-3 model options & Efficiency Grade (`A–F`):** Returns 3 sorted eligible alternatives + valid grade.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/cost-engine/calculator.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `calculator.ts` and `snippets.ts`**
  Implement the 5-stage multiplicative pipeline, `Δ_downgrade` / `Δ_routing` decomposition, break-even cache guard (`r_rw = 10`), Top-3 alternatives, Efficiency Grade (`A–F`), and tailored 10-line Copy-Paste Fix Snippet generator.
- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/cost-engine/calculator.test.ts`
  Expected: PASS (all 7+ tests green).
- [ ] **Step 5: Commit**
  `git add src/lib/cost-engine/ tests/cost-engine/calculator.test.ts && git commit -m "feat: implement 5-stage zero-double-counting cost engine and fix snippets"`

---

### Task 4 (Day 2): Neon Postgres Schema, Drizzle Client, Rate Limiter & Spend Cap
**Files:**
- Create: `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`, `src/lib/security/rate-limit.ts`, `src/lib/security/spend-cap.ts`
- Test: `tests/security/spend-cap.test.ts`

**Interfaces:**
- Produces: Drizzle tables (`reports`, `leads`, `rateLimits`, `llmUsageDaily`), `checkAndConsumeRateLimit(ipHash, bucket, limit, windowMs)`, `checkSpendCap(): Promise<{ allowed: boolean; spentUsd: number }>`, `recordLlmSpend(usd: number): Promise<void>`, `hashIp(ip: string): string`

- [ ] **Step 1: Write failing test for spend-cap circuit breaker & IP hashing**
  In `tests/security/spend-cap.test.ts`, test:
  - Soft circuit breaker blocks at `>= $4.50/day` (preserving hard `<= $5.00/day` ceiling).
  - Worst-case cost estimation for aborted/timed-out calls (`maxOutputTokens * outputRate`) is non-zero and bounded.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/security/spend-cap.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `src/db/schema.ts`, `src/db/index.ts`, `rate-limit.ts`, and `spend-cap.ts`**
  Define `reports` (slug, sanitized `input_json`, `result_json`, `total_baseline_usd`, `total_optimized_usd`, `efficiency_grade`), `leads` (`report_id`, `email`, `company`, `role`, `monthly_spend_band`, `lead_type`, `email_status`), `rate_limits`, and `llm_usage_daily` using `@neondatabase/serverless` HTTP driver and atomic `INSERT ... ON CONFLICT DO UPDATE`.
- [ ] **Step 4: Run test & push schema to Neon**
  Run: `npx vitest run tests/security/spend-cap.test.ts`
  Expected: PASS. (Run `npx drizzle-kit push` once `DATABASE_URL` is configured).
- [ ] **Step 5: Commit**
  `git add src/db/ src/lib/security/ drizzle.config.ts tests/security/spend-cap.test.ts && git commit -m "feat: add Neon Drizzle schema, atomic rate limiter, and $5/day spend cap"`

---

### Task 5 (Day 3): Workload Intake Form, 1-Click Presets & Plain-English Schema Validation
**Files:**
- Create: `src/lib/intake/schema.ts`, `src/lib/intake/presets.ts`, `src/components/WorkloadForm.tsx`, `src/components/PlainEnglishBox.tsx`
- Test: `tests/intake/schema.test.ts`

**Interfaces:**
- Consumes: `MODEL_CATALOG`, `WorkloadLine` from Task 2
- Produces: `WorkloadInputSchema`, `ParsedWorkloadResponseSchema`, `PRESETS`, `<WorkloadForm />`, `<PlainEnglishBox />`

- [ ] **Step 1: Write failing tests for Zod intake schema & fallback validation**
  In `tests/intake/schema.test.ts`, test:
  - Valid plain-English extracted JSON with `inferredFields` passes validation.
  - Malformed JSON, negative tokens, unknown provider, or input `< 10` / `> 1500` chars fails cleanly without throwing uncaught errors.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/intake/schema.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement Zod schemas, 4 realistic presets, and `localStorage`-persisted form UI**
  Build `WorkloadForm.tsx` (persists `{ lines, inferredFields }` in `localStorage`, clears `inferred` badge on field edit, accessible labels + keyboard navigation) and `PlainEnglishBox.tsx` (disabled cleanly when `aiEnabled === false`, shows editable extracted lines + `Inferred` badges before calculation).
- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/intake/schema.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/lib/intake/ src/components/WorkloadForm.tsx src/components/PlainEnglishBox.tsx tests/intake/schema.test.ts && git commit -m "feat: add workload form with localStorage persistence, presets, and Zod intake schemas"`

---

### Task 6 (Day 3): Plain-English AI Intake API & Calculate API Routes
**Files:**
- Create: `src/app/api/parse-workload/route.ts`, `src/app/api/calculate/route.ts`, `PROMPTS.md`
- Test: `tests/api/parse-workload.test.ts`

**Interfaces:**
- Consumes: `ParsedWorkloadResponseSchema` (Task 5), `calculateAudit` (Task 3), `checkAndConsumeRateLimit` & `checkSpendCap` (Task 4), `reports` table (Task 4)
- Produces: `POST /api/parse-workload`, `POST /api/calculate` (returns `{ slug, audit }`), and `PROMPTS.md`

- [ ] **Step 1: Write failing test for `/api/parse-workload` fallback & spend-cap gate**
  In `tests/api/parse-workload.test.ts`, test (with mocked LLM/DB helpers):
  - Returns `{ fallback: true, reason: 'ai_disabled' | 'spend_cap_reached' | 'invalid_output' }` with HTTP 200/429 gracefully when AI is off, cap is hit, or LLM returns invalid JSON.
  - Records worst-case spend when an LLM call aborts/times out.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/api/parse-workload.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `/api/parse-workload`, `/api/calculate`, and `PROMPTS.md`**
  Wire per-IP rate limits, `ENABLE_AI_INTAKE` toggle, 8-second `AbortController` timeout, `zod` validation, `reports` insert (returning 8-char nanoid `slug`), and document exact prompt + failed prompt iterations in `PROMPTS.md`.
- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/api/parse-workload.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/app/api/parse-workload/ src/app/api/calculate/ tests/api/parse-workload.test.ts PROMPTS.md && git commit -m "feat: add rate-limited AI intake and deterministic calculate API routes"`

---

### Task 7 (Day 4): Results View, Waste Waterfall SVG, 60fps Sliders & Conditional CTAs
**Files:**
- Create: `src/components/ResultsView.tsx`, `src/components/WasteWaterfall.tsx`, `src/components/ModelComparisonTable.tsx`, `src/components/FixSnippetCard.tsx`, `src/components/LeadCaptureCard.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `AuditResult`, `calculateAudit`, `generateFixSnippet` (Task 3)
- Produces: Interactive Results UI with Efficiency Grade (`A–F`), inline SVG Waste Waterfall, 60fps client-side sensitivity sliders (*"Preview only — save to update share link"*), Top-3 model table, Copy-Paste Fix Snippet, and 3-tier conditional CTAs (`>$1,000/mo`, `$50–$1,000/mo`, `<$50/mo`).

- [ ] **Step 1: Build `WasteWaterfall.tsx` and `ModelComparisonTable.tsx`**
  Use pure inline SVG/HTML for `WasteWaterfall.tsx` (zero heavy chart JS, accessible `aria-label` + data table fallback for screen readers) and `ModelComparisonTable.tsx` for Top-3 alternatives per line.
- [ ] **Step 2: Build `FixSnippetCard.tsx`, `LeadCaptureCard.tsx`, and `ResultsView.tsx`**
  Wire 60fps client-side sliders using `calculateAudit` in memory (no DB write on drag), copy-to-clipboard button, and all 3 CTA states (`> $1,000/mo` Meterline call booking, `$50–$1,000/mo` report save, `< $50/mo` honest optimal + *"Tell me when prices drop for my stack"*).
- [ ] **Step 3: Wire `src/app/page.tsx` end-to-end**
  Ensure mobile-first layout, `next/font/google` with `display: 'swap'`, and zero CLS.
- [ ] **Step 4: Verify lint, types, and build**
  Run: `npm run lint; npx tsc --noEmit; npm run build`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/components/ src/app/page.tsx && git commit -m "feat: add Results page with Waste Waterfall SVG, 60fps sliders, fix snippet, and CTAs"`

---

### Task 8 (Day 5): Lead Capture API, Email Adapter, Shareable `/r/[slug]` & `next/og` Card
**Files:**
- Create: `src/lib/email/send-report.ts`, `src/app/api/leads/route.ts`, `src/app/r/[slug]/page.tsx`, `src/app/r/[slug]/opengraph-image.tsx`, `src/lib/reports/public-report.ts`, `public/fonts/Inter-Bold.ttf`
- Test: `tests/reports/public-report.test.ts`

**Interfaces:**
- Consumes: `reports` & `leads` tables (Task 4), `ResultsView` (Task 7)
- Produces: `getPublicReportBySlug(slug): Promise<PublicReport | null>` (guaranteed PII-free), `POST /api/leads`, `/r/[slug]`, `/r/[slug]/opengraph-image`

- [ ] **Step 1: Write failing test proving PII stripping on public reports**
  In `tests/reports/public-report.test.ts`, assert `PublicReport` type/serializer strips `email`, `company`, `role`, and `ipHash` even if present in input objects.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/reports/public-report.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `public-report.ts`, `send-report.ts`, `/api/leads`, `/r/[slug]/page.tsx`, and `opengraph-image.tsx`**
  - `send-report.ts`: Nodemailer SMTP (if `SMTP_USER`/`SMTP_PASS`) or Resend (if `RESEND_API_KEY` + `EMAIL_FROM`), non-blocking if email fails.
  - `opengraph-image.tsx`: Satori **Flexbox-only**, bundled local `.ttf` font, `try/catch` fallback card for unknown slugs.
  - `/r/[slug]/page.tsx`: `generateMetadata` with `openGraph` and `twitter: { card: 'summary_large_image' }`.
- [ ] **Step 4: Run full Vitest suite**
  Run: `npx vitest run`
  Expected: All 10+ tests PASS.
- [ ] **Step 5: Commit**
  `git add src/lib/email/ src/lib/reports/ src/app/api/leads/ src/app/r/ public/fonts/ tests/reports/ && git commit -m "feat: add lead capture, email adapter, PII-free /r/[slug], and next/og card"`

---

### Task 9 (Day 5–6): Entrepreneurial Docs, Engineering Docs, Live Verification & Polish
**Files:**
- Create: `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`, `ARCHITECTURE.md`, `README.md`, `TESTS.md`, `BUILD_LOG.md`, `RETRO.md`

- [ ] **Step 1: Write Entrepreneurial Docs (Days 5–6)**
  Using `copywriting` and `product-marketing` skills, author `GTM.md` (300–700 words), `UNIT_ECONOMICS.md` (300–700 words), `LANDING_COPY.md` (≤10-word hero, ≤25-word subhead, mocked social proof labeled mocked, 5-question FAQ), and `METRICS.md` (200–500 words, non-DAU North Star). Format user's **3 real 10–15 min interviews** in `CUSTOMER_CONVERSATIONS.md` (150–300 words each, 3+ direct quotes).
- [ ] **Step 2: Deploy to Vercel & Run Chrome DevTools Lighthouse + A11y Audit**
  Verify live URL `/`, Plain-English fallback, `/r/[slug]`, and `/r/[slug]/opengraph-image`. Verify Lighthouse Mobile: Performance `>= 85`, Accessibility `>= 90`, Best Practices `>= 90`.
- [ ] **Step 3: Write `ARCHITECTURE.md`, `TESTS.md`, `README.md`, `BUILD_LOG.md` (6 entries), `RETRO.md` (5 answers × 150–400 words)**
  Include 3+ screenshots + demo video link in `README.md`, Mermaid diagram in `ARCHITECTURE.md` (via `diagram-design` skill), and verify all 14 root files exist.
- [ ] **Step 4: Final Verification Gate (`verification-before-completion`)**
  Run: `npm run lint; npx tsc --noEmit; npx vitest run; npm run build` and `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` (confirm `>= 5` distinct days) and verify green GitHub Actions on `main`.
- [ ] **Step 5: Commit**
  `git add -A && git commit -m "docs: finalize README, ARCHITECTURE, BUILD_LOG, RETRO, TESTS, and GTM docs"`

