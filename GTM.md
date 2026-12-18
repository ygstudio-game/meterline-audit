# Go-To-Market Plan — Meterline Audit

## 1. Ideal Customer Profile (ICP)

- **Primary Buyer / Champion (Exact Job Title):** **Head of AI, VP of Engineering, or Founding Engineer**
- **Company Stage & Size:** **Seed to Series B B2B SaaS or AI-native product teams** (10–120 employees) with at least one LLM feature in production.
- **Spend & Stack Trigger:** Spending **$3,000–$50,000/month** across OpenAI, Anthropic, or Gemini because they picked a flagship model (`GPT-6.3 Astra`, `Claude Opus 5.5`) at launch and never revisited routing, prompt caching, or batching.
- **Anti-Persona (Who We Do Not Target):** Hobbyists spending `< $50/mo` on personal API keys, or Fortune 500 enterprises locked into multi-year cloud marketplace commits (AWS Bedrock / Azure PTU) with dedicated FinOps teams.

---

## 2. $0-Budget Plan to Reach 100 Active Users in 30 Days

**Goal:** 100 engineers/founders completing a full audit on `https://meterline-audit.vercel.app/` (and >= 25 saved/shared reports) within 30 days at **$0 paid ad spend**.

### Week 1 (Days 1–7): Direct Founder & AI-Engineer Seeding (Target: 25 Users)
- **Channel:** Direct 1:1 outreach in developer Discords, IndieHackers, and LinkedIn/X DMs to builders who recently posted about rising OpenAI/Anthropic bills.
- **Tactic:** Offer a 60-second teardown using their public architecture or CSV export and send them a pre-built `/r/[slug]` audit receipt.
- **Target:** 30 DMs/day -> 25 completed audits, 3–5 live 15-minute interviews.

### Week 2 (Days 8–14): Show HN + Technical Tear-Down Post (Target: +35 Users)
- **Channel:** Hacker News (`Show HN: Meterline Audit – A deterministic 5-stage LLM cost calculator with zero double-counting`) + Dev.to / Hashnode cross-post (copy in `LAUNCH_POST.md`).
- **Tactic:** Lead with the engineering hook—why naive calculators double-count `90% cache + 50% batch + downgrade = >100% off`, and how our 5-stage sequential engine + Mistral/Groq non-stacking rules work.
- **Target:** 350–600 page visits -> 35+ completed audits (cold-start `Load Example Workload` + interactive 60/40 calculator above the fold).

### Week 3 (Days 15–21): X/Twitter Thread + Community Benchmarks (Target: +25 Users)
- **Channel:** X/Twitter 6-post launch thread (`LAUNCH_POST.md`) + `r/LocalLLaMA` / `r/SaaS` case-study posts.
- **Tactic:** Share anonymized before/after Thermal Audit Receipts (`/r/[slug]/opengraph-image`) showing real savings breakdowns (e.g., RAG pipeline cut from `$4,800/mo` to `$1,420/mo`).
- **Target:** 25+ completed audits and 10+ saved reports.

### Week 4 (Days 22–30): Engineering Blog Embeds & Price-Alert Loop (Target: +15+ Users)
- **Channel:** Partner with 5–10 AI engineering bloggers / newsletter writers (Substack, Ghost, personal dev blogs).
- **Tactic:** Give authors our 1-line `<script src="https://meterline-audit.vercel.app/embed.js"></script>` widget so readers can calculate model downgrade + caching savings inline without leaving the article.
- **Target:** 15+ recurring weekly audits from embedded readers + organic shares.

---

## 3. The Meterline-Only Distribution Channel

Unlike generic prompt calculators or static pricing tables, Meterline's core distribution loop relies on **two assets only Meterline can natively pair**:

1. **PII-Free Shareable Thermal Audit Receipts (`/r/[slug]` + `1200×630` OG Card):**
   - Engineers don't share raw spreadsheets with their CTO or `#eng-infra` Slack channel—they share a crisp, stripped-of-PII URL that renders a clean receipt and Efficiency Grade (`A–F`) in Slack/Linear/X previews.
   - Every shared receipt carries a **1-click "Run Your Own Audit"** loop back to the calculator.
2. **Price-Change Alert Flywheel (`/api/cron/price-alerts`):**
   - Whenever OpenAI, Anthropic, Gemini, Mistral, DeepSeek, or Groq updates token pricing in `models.ts`, Meterline automatically re-runs saved reports and emails subscribers when their optimized monthly bill shifts by `>= $5/mo` or `>= 5%`—bringing users back at the exact moment they are ready to switch providers or lock in Meterline's 20% committed capacity.
