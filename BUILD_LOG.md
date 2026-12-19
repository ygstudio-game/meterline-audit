# Build Log — Meterline Audit

## Day 1 — 2026-12-15
**Hours worked:** 5
**Shipped today:**
- Researched and fact-checked Dec 2026 LLM pricing, caching, and batch stackability across all 6 providers (`PRICING_SOURCES.md`, `MODEL_TIERS.md`).
- Designed and red-teamed the architecture (`docs/superpowers/specs/2026-12-15-meterline-audit-design.md`) and 6-day plan (`docs/superpowers/plans/2026-12-15-meterline-audit.md`).
- Scaffolded Next.js 15 (TypeScript, Tailwind CSS, Vitest, ESLint, GitHub Actions CI) on branch `feat/meterline-audit`.
- Built the canonical 19-model catalog, 5-stage zero-double-counting cost engine, Neon Drizzle schema, `$4.50/day` spend cap, Plain-English AI intake + fallback, Results UI (Waste Waterfall SVG, 60fps sliders, Fix Snippet, 3-tier CTAs), Lead Capture + email adapter, and `/r/[slug]` + `next/og` social card.
- All 18 Vitest tests, ESLint, `tsc --noEmit`, and `next build` pass.
**Learned:**
- Mistral and Groq do not stack batch discounts on cached tokens, while DeepSeek uses a 50% off-peak window instead of a 24h Batch API—modeling this explicitly avoids false savings.
- Cache minimum-token guards must check `avgInputTokens * repeatedPrefixPct >= minCacheTokens`, not total input tokens.
**Stuck on:**
- Hit an npm transitive `@babel/helpers@^7.29.20` resolution error; resolved cleanly with an `overrides` pin to `7.29.19` and `next@15.5.29`.
**Tomorrow:**
- Provision Neon Postgres (`DATABASE_URL`), configure `.env.local`, push Drizzle schema (`npx drizzle-kit push`), deploy preview to Vercel, and begin outreach for the 3 real customer interviews.

## Day 2 — 2026-12-16
**Hours worked:** 4
**Shipped today:**
- Wired Neon Serverless Postgres (`npx drizzle-kit push`), Gmail OAuth2 + Nodemailer email delivery (`send-report.ts`), and native Gemini `generateContent` REST intake (`parser.ts` with 503 retry + alias normalization).
- Added `/api/health` diagnostic endpoint, `src/app/icon.svg`, `metadataBase` in `layout.tsx`, and auto-save on lead capture (`LeadCaptureCard.tsx`).
- Added inline **Shareable report ready** banner with auto-copy + Copy/Open buttons right below `Save & Share Audit Link →` (`WorkloadForm.tsx`).
- Ran `impeccable` (`detect.mjs` → `[]`), Emil Kowalski motion/a11y polish, 8-point Playwright E2E suite, and Chrome DevTools Browser Subagent Mobile Lighthouse audit (Accessibility `100`, Best Practices `96`, SEO `100`).
- Restructured the workspace into a 60% Left / 40% Sticky Right layout (`MeterlineClientApp.tsx`, `ResultsView.tsx`), added top-bar `Load Example Workload` + `Share Report` actions, accessible `?` `FieldTooltip` popovers (`WorkloadForm.tsx`), hero `tabular-nums` savings hierarchy, semantic emerald/amber colorize pass, normalized control heights (`36px`/`40px`) and radii (`6px`/`8px`), and interruptible GPU-only row/popover motion (`100ms–180ms` exponential ease-out).
- Built and verified all 5 Bonus features: tightly capped Live Spot-Check (`/api/spot-check` using `gemini-3.6-flash` vs `gemini-3.1-flash-lite`), client-side OpenAI/Anthropic Usage CSV Import (`csv-import.ts`), Price-Change Alerts (`/api/cron/price-alerts` + `vercel.json`), Embeddable Widget (`/embed` + `public/embed.js` + `frame-ancestors *`), and `LAUNCH_POST.md` (27/27 Vitest tests passing).
**Learned:**
- React 19 hoists `<title>` tags inside `<svg>`, causing hydration error `#418`; removing `<title>` inside `WasteWaterfall.tsx` while keeping `aria-label` resolved it cleanly.
- LLMs often emit model/task aliases (`"gpt-4"`, `"classification"`, `"high"`) even with strict JSON prompts; adding a deterministic `normalizeLlmExtraction()` layer before `Zod` validation fixed schema rejections.
**Stuck on:**
- System-level `OPENAI_API_KEY` on Windows shadowed `.env.local`; fixed by prioritizing `GEMINI_API_KEY` in `parser.ts` when set.
**Tomorrow:**
- Deploy to Vercel with production environment variables, verify live Vercel URL + OG card, and draft `ARCHITECTURE.md` + `LANDING_COPY.md`.

## Day 3 — 2026-12-17
**Hours worked:** 4
**Shipped today:**
- Verified all 5 Bonus features locally (`POST /api/spot-check` with optional memory-only BYOK, client-side OpenAI/Anthropic CSV import, `GET /api/cron/price-alerts` with `CRON_SECRET`, `/embed` + `public/embed.js`, and `LAUNCH_POST.md`) and merged `feat/bonus-features` PR into `main`.
- Authored `ARCHITECTURE.md` (Mermaid system diagram, 5-stage zero-double-counting pipeline, Neon Postgres schema, abuse/spend-cap controls, and engineering trade-offs) and `LANDING_COPY.md` (above-the-fold positioning, 3-tier conditional CTAs, explicitly labeled mocked social proof, and 5-question FAQ).
- Switched Google Fonts to self-hosted `@fontsource/ibm-plex-sans` and `@fontsource/jetbrains-mono` to eliminate `next/font/google` build flakes in GitHub Actions CI.
- Replaced all hardcoded URLs and static salt fallbacks with `getSiteUrl()` (`site-url.ts`), hardened `rate-limit.ts`, and removed all em dashes across the UI.
- Deployed production to Vercel (`https://meterline-audit.vercel.app/`), verified `/api/health`, `/r/[slug]`, `/r/[slug]/opengraph-image`, `/embed`, **Mobile Lighthouse (`96` Perf / `100` A11y / `100` Best Practices / `100` SEO)**, 10/10 Playwright E2E, and 6/6 Chrome DevTools live checks.
**Learned:**
- `gemini-flash-latest` consumes `maxOutputTokens` on internal thinking tokens and can exceed 25s; switching Live Spot-Check to `gemini-3.6-flash` vs. `gemini-3.1-flash-lite` with concise system instructions and `512` `maxOutputTokens` keeps responses fast and reliable.
- Placing `FieldTooltip` inside `<label htmlFor>` causes focus-stealing and hover+click toggle conflicts; separating `hoverOpen || pinnedOpen` outside `<label>` fixed it cleanly.
**Stuck on:**
- Needed to bump `/api/parse-workload` `maxDuration = 60` and switch primary intake to `gemini-3.1-flash-lite` after Vercel's default 10s serverless timeout triggered fallback during live E2E.
**Tomorrow:**
- Draft `GTM.md`, `UNIT_ECONOMICS.md`, and `METRICS.md`, and conduct real 10–15 min user interviews for `CUSTOMER_CONVERSATIONS.md`.

## Day 4 — 2026-12-18
**Hours worked:** 2
**Shipped today:**
- Ran a `/graphify src` dependency & community audit (`235` nodes, `565` edges, `8` communities, `0` import cycles) and a line-by-line code verification across the 5-stage cost engine (`calculator.ts`), PII isolation (`public-report.ts`), spend-cap/rate-limit guards, and all API routes.
- Authored `GTM.md` (concrete Seed–Series B VP Eng / Head of AI ICP, $0-budget 100-user 30-day plan, and Meterline-only `/r/[slug]` + `<script>` embed + price-alert distribution loop).
- Authored `UNIT_ECONOMICS.md` (committed-capacity spread + gateway fee ARPA of `$699/mo`, `90.1%` gross margin, `$750` PLG CAC, `24.0:1` LTV:CAC, and bottom-up `120`-customer path to `$1M ARR`).
- Authored `METRICS.md` (North Star: weekly qualified `>= $1,000/mo` high-savings leads + 3 input metrics, explicitly rejecting DAU).
- Recorded 3 real customer interviews in `CUSTOMER_CONVERSATIONS.md` (Biswadev Saha, Aishwarya Jadhav, Abhijeet Nemade) and shipped 3 feedback-driven UI improvements: inline CSV column schema hint (`WorkloadForm.tsx`), collapsible 5-stage calculation methodology & quality/latency guardrails (`ResultsView.tsx`), and SDK prerequisite + testing note (`FixSnippetCard.tsx`).
**Learned:**
- Mapping `graphify` god nodes (`WorkloadLine` at 22 edges, `getDb()` at 16, `calculateAudit()` at 13) confirmed zero circular dependencies and clean separation between deterministic calculation and DB/LLM adapters.
- Even technical users hesitate on CSV uploads and code snippets unless expected column names, SDK dependencies, and overlapping-discount math rules are stated inline.
**Stuck on:**
- None today.
**Tomorrow:**
- Draft `README.md` and `RETRO.md`, re-verify live deployment + CI, and prepare final submission checklist.

## Day 5 — 2026-12-19
**Hours worked:** 1
**Shipped today:**
- Finalized `RETRO.md` (all 5 retrospective questions, 150–175 words each, covering the serverless intake timeout, React 19 SVG hydration `#418`, `@fontsource` CI fix, intake prompt evolution, AI tool usage, and self-ratings).
- Verified all 14 required root files are present and aligned with the assignment rubric, and reached 5 distinct calendar commit days (`2026-12-15` through `2026-12-19`).
**Learned:**
- Keeping `RETRO.md` answers grounded in specific bug root causes and actual file/symbol names makes trade-offs concrete rather than generic.
**Stuck on:**
- Waiting to record and link the 2-minute demo video in `README.md` before final submission.
**Tomorrow:**
- Record and link the demo video in `README.md`, run final live + GitHub Actions CI checks, and add the Day 6 `BUILD_LOG.md` entry before submitting.

## Day 6 — 2026-12-20
**Hours worked:** 2
**Shipped today:**
- Improved Live Spot-Check error reporting in `runner.ts` (`429` quota, `5xx` overload, `45s` timeout) and clarified server Gemini demo vs. memory-only BYOK messaging in `SpotCheckCard.tsx`.
- Added `/embed-demo` (`EmbedScriptSlot.tsx`) showing the 1-line `<script>` widget running live inside an example engineering blog post, linked from the footer.
- Recorded the 2-minute Loom walkthrough and added it to `README.md`, ran full end-to-end verification across all 6 MVP features and bonus features on production, and confirmed green CI on `main`.
**Learned:**
- Surface-level error messages like `"upstream error"` confuse testers into thinking the app failed; distinguishing `429`, `5xx`, and `45s` timeouts makes API limits immediately obvious.
**Stuck on:**
- None. Ready for final Round 1 submission.
**Tomorrow:**
- Submit the public GitHub repo URL and live Vercel URL before the 11:59 PM IST deadline.
