# Go-To-Market Plan: Meterline Audit

## 1. Ideal Customer Profile (ICP)

- **Primary Buyer (Exact Job Title):** **Head of AI, VP of Engineering, or Founding Engineer**
- **Company Stage:** **Seed to Series B B2B SaaS or AI-native startups** (10-120 employees) running at least one LLM feature in production.
- **Spend Trigger:** **$3,000-$50,000/month** across OpenAI, Anthropic, or Gemini after picking a flagship model (`GPT-6.3 Astra`, `Claude Opus 5.5`) at launch without revisiting routing, caching, or batching.
- **Anti-Persona:** Hobbyists spending `< $50/mo`, or Fortune 500 teams locked into AWS Bedrock / Azure PTU marketplace commits.

### The Moment They Need This Tool
- **What just happened:** Monthly LLM API spend doubled after a feature launch, or the CTO asked why AI gross margin dropped before a board review.
- **What they search for:** *"reduce OpenAI API bill"*, *"LLM prompt caching calculator"*, *"cheaper alternative to Claude Opus for classification"*, *"OpenAI batch API savings"*.

### Where They Spend Time Online
- **Communities & Discords:** Latent Space Discord, OpenAI Developer Forum, `r/LocalLLaMA`, `r/SaaS`, Hacker News (`Show HN`), IndieHackers.
- **Newsletters:** *The Pragmatic Engineer*, *TLDR AI*, *Latent Space*, *Import AI*.
- **X Lists:** AI infra builders sharing inference benchmarks and LLM cost teardowns.

---

## 2. $0-Budget Plan to Reach 100 Active Users in 30 Days

**Goal:** 100 engineers/founders completing a full audit on `https://meterline-audit.vercel.app/` (and >= 25 saved reports) in 30 days at **$0 ad spend**.

- **Week 1 (Direct Outreach, Target: 25 Users):** Send 30 personalized DMs/day on IndieHackers, LinkedIn, X, and developer Discords to builders discussing rising LLM bills; offer a 60-second teardown and pre-built `/r/[slug]` receipt.
- **Week 2 (Show HN + Dev.to, Target: +35 Users):** Launch `Show HN: Meterline Audit - A deterministic 5-stage LLM cost calculator with zero double-counting` (`LAUNCH_POST.md`), leading with why naive calculators double-count `90% cache + 50% batch`.
- **Week 3 (X Thread + Reddit, Target: +25 Users):** Publish the 6-post X thread and anonymized `/r/[slug]/opengraph-image` before/after breakdowns in `r/LocalLLaMA` and `r/SaaS`.
- **Week 4 (Blog Embeds, Target: +15+ Users):** Partner with 5-10 AI engineering bloggers to drop `<script src="https://meterline-audit.vercel.app/embed.js"></script>` directly into cost-optimization posts.

### What Good Week-1 Numbers Look Like
- **25+ completed audits**, **>= 5 saved `/r/[slug]` reports** (`20%` save rate), **>= 2 high-savings (`>= $1,000/mo`) call requests**, and median time-to-first-result under 45 seconds.

---

## 3. The Meterline-Only Distribution Channel

1. **PII-Free Shareable Receipts (`/r/[slug]` + `1200x630` OG Card):** Engineers drop a clean receipt URL (email/company stripped) into `#eng-infra` Slack channels and CTO reviews, with a 1-click link to run a fresh audit.
2. **Automated Price-Change Alerts (`/api/cron/price-alerts`):** When provider rates change in `src/lib/cost-engine/models.ts`, Meterline re-runs saved reports and emails users whose optimized bill shifts by `>= $5/mo` or `>= 5%`.
