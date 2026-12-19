# Meterline Audit: Deterministic LLM Cost Optimizer

**Live App:** [https://meterline-audit.vercel.app/](https://meterline-audit.vercel.app/)  
**Demo Video:** [Watch 2-Minute Walkthrough on Loom](https://www.loom.com/share/edc80519f2104528aea98fc3520538a3)

**Meterline Audit** is a free, no-login LLM API cost analyzer built for engineering leads, founders, and AI engineers running production workloads across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq. Visitors can describe their stack in plain English, upload an OpenAI or Anthropic usage CSV, or edit workload lines directly to get an itemized 5-stage savings breakdown with zero double-counting, a copy-paste code fix, and a PII-free shareable `/r/[slug]` audit receipt.

---

## Screenshots

### 1. 60/40 Interactive Calculator & Sticky Savings Receipt (Desktop)
![Calculator Workspace](docs/screenshots/01-calculator-workspace.png)

### 2. Calculation Methodology, Model Comparison & Live Spot-Check
![Methodology and Models](docs/screenshots/02-methodology-and-models.png)

### 3. Mobile-Responsive Audit Workspace (390x844)
![Mobile View](docs/screenshots/03-mobile-view.png)

---

## Quick Start

### 1. Install & Configure Environment Variables
```bash
git clone https://github.com/ygstudio-game/meterline-audit.git
cd meterline-audit
npm install
cp .env.example .env.local
```

Required and optional environment variables (see `.env.example`):

| Variable | Purpose | Required? |
| :--- | :--- | :--- |
| `DATABASE_URL` | Neon Serverless Postgres connection string (`reports`, `leads`, `rate_limits`, `llm_usage_daily`) | Yes (for persistence) |
| `GEMINI_API_KEY` | Server-side Gemini key for Plain-English Intake and Live Spot-Check | Optional (`ENABLE_AI_INTAKE=false` works offline) |
| `OPENAI_API_KEY` | Fallback server-side OpenAI key for intake | Optional |
| `ENABLE_AI_INTAKE` | Feature flag (`true` / `false`) to toggle LLM endpoints | Recommended |
| `IP_HASH_SALT` | Secret salt for hashing client IPs in `rate_limits` | Yes in prod |
| `CRON_SECRET` | Bearer secret protecting `GET /api/cron/price-alerts` | Optional (for cron) |
| `NEXT_PUBLIC_SITE_URL` | Public origin for `/r/[slug]` email links and OG tags | Yes in prod |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REFRESH_TOKEN` / `EMAIL_SENDER_ADDRESS` | Gmail OAuth2 + Nodemailer transactional email delivery (or `RESEND_API_KEY`) | Optional |

### 2. Push Database Schema & Run Locally
```bash
npx drizzle-kit push
npm run dev
```
Open `http://localhost:3000`.

### 3. Run Verification Checks
```bash
npm run lint
npm run typecheck
npx vitest run
npm run build
```

### 4. Deploy to Vercel
```bash
vercel --prod
```
Add the production environment variables in Vercel Project Settings -> Environment Variables, and ensure `vercel.json` is present for the weekly `/api/cron/price-alerts` sweep.

---

## Decisions (5 Key Trade-Offs & Why)

1. **Deterministic TypeScript Cost Engine vs. LLM-Computed Savings:**  
   LLMs hallucinate arithmetic and routinely double-count overlapping discounts (`90% caching + 50% batch = >100% off`). Keeping the LLM strictly inside `/api/parse-workload` (behind Zod validation and a manual fallback) while running all 5 pricing stages in pure TypeScript (`src/lib/cost-engine/calculator.ts`) guarantees repeatable math and 60fps client-side What-If sliders.
2. **Sequential 5-Stage Pipeline with Non-Stacking Guards vs. Additive Percentages:**  
   Applying Model Downgrade -> Routing -> Prompt Caching -> Batching -> Meterline 20% sequentially against the *remaining* spend guarantees `ΣΔ === C0 - Cfinal`. We also modeled provider constraints explicitly (10:1 cache read/write ratio, `1,024`-token minimum prefix guard, and Mistral/Groq non-stacking cache+batch rules) instead of showing inflated savings.
3. **Self-Hosted `@fontsource` Fonts vs. `next/font/google`:**  
   `next/font/google` threw a build-time parser error in GitHub Actions CI. Bundling `@fontsource/ibm-plex-sans` and `@fontsource/jetbrains-mono` eliminated external network fetches during `next build` and kept Lighthouse Performance at `96`.
4. **Separate `leads` and `reports` Tables vs. Single Report Row:**  
   Storing email, company, and role in `leads` and querying only `reports` in `getPublicReportBySlug()` ensures public `/r/[slug]` pages and `opengraph-image` cards cannot leak PII even if serialized directly.
5. **Memory-Only BYOK + Tightly Capped Gemini Tiers for Live Spot-Check:**  
   Rather than storing user API keys in `localStorage` or Postgres, optional BYOK keys stay in React component state for a single request, while default comparisons run on server-side `gemini-3.6-flash` vs. `gemini-3.1-flash-lite` under the shared `$4.50/day` spend cap and `5/day` IP rate limit.

---

## Repository Docs
- **Engineering:** [ARCHITECTURE.md](ARCHITECTURE.md) · [BUILD_LOG.md](BUILD_LOG.md) · [RETRO.md](RETRO.md) · [TESTS.md](TESTS.md) · [PRICING_SOURCES.md](PRICING_SOURCES.md) · [MODEL_TIERS.md](MODEL_TIERS.md) · [PROMPTS.md](PROMPTS.md)
- **Entrepreneurial:** [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY.md](LANDING_COPY.md) · [METRICS.md](METRICS.md) · [LAUNCH_POST.md](LAUNCH_POST.md)

