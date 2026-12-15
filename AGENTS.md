# AGENTS.md — Meterline LLM Cost Optimizer (Credex Round 1)

## Project Mission
Build a free, public, Product-Hunt-ready **LLM Cost Optimizer** web app for **Meterline** (fictional company selling discounted committed-use LLM API capacity + smart routing gateway) within a **6-day window** (due Day 6, 11:59 PM IST).

## Non-Negotiable Assignment Rules
1. **Deterministic Math Only:** Use an LLM **only** for Plain-English intake parsing (JSON + Zod schema validation + manual fallback). Cost calculations, downgrades, caching, batching, routing, and Meterline's 20% discount MUST be 100% deterministic TypeScript.
2. **Zero Double-Counting:** Apply levers in strict sequential order:
   1. Unified Model Downgrade & Routing Allocation
   2. Long-Context Rate Resolution
   3. Prompt Caching (Input only, with break-even guard)
   4. Batch / Off-Peak Pricing (respecting provider cache+batch stackability)
   5. Meterline 20% Committed Capacity Discount (last)
3. **Cost & Abuse Safety:** Hard daily LLM spend cap **≤ $5.00/day** (soft circuit breaker at $4.50/day → manual form fallback), per-IP rate limiting, max input length, and **zero secrets** in repo or client bundle.
4. **No PII on Public URLs:** `/r/[slug]` and `/r/[slug]/opengraph-image` must strip email and company name.
5. **Lighthouse Mobile Targets:** Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90.
6. **Git & Daily Discipline:** Meaningful Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) across **at least 5 distinct calendar days**, paired with 6 daily entries in `BUILD_LOG.md`.
7. **Automated Checks:** Minimum **8 tests** (`TESTS.md`), green `.github/workflows/ci.yml` (lint, `tsc --noEmit`, tests) on `main`.

## Knowledge Base (`docs/research/`)
Before making pricing, tiering, product, or infra decisions, read:
- `docs/research/01-pricing-and-models.md` — Official Dec 2026 pricing, caching, and batch stackability across all 6 providers.
- `docs/research/02-quality-tiers-and-math.md` — Benchmark-backed quality tiers and exact 5-stage cost engine formulas.
- `docs/research/03-competitors-and-differentiation.md` — Competitor gaps and differentiating UX features (Waste Waterfall, Efficiency Grade A–F, Audit Receipt, Copy-Paste Fix Snippet).
- `docs/research/04-stack-and-architecture.md` — Next.js 15 + Neon Postgres + Drizzle + Resend + Vercel Hobby architecture & abuse protection.
- `docs/research/05-blogs-oss-and-talks.md` — Production insights (cache-switching penalty, static-top/dynamic-bottom prompt ordering, CPSO).

## Automatic Skill & MCP Routing
See `.agents/rules/meterline-assignment.md` for the exact **when/where/how** playbook for every installed skill and MCP tool. Always invoke the matching skill *before* starting work in that domain.

