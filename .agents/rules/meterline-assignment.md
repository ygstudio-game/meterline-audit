---
trigger: always_on
description: Automatic skill & MCP routing rules for building, testing, documenting, and shipping the Meterline LLM Cost Optimizer assignment.
---

# Agent Skill & MCP Routing Playbook

Every agent working in this repository MUST follow these automatic skill triggers. Never improvise when an installed skill covers the task.

## 1. Process & Workflow Skills (Always First)
| Phase / Trigger | Skill to Invoke | How & Where to Use |
| :--- | :--- | :--- |
| Starting any new feature, UI, or design decision | `brainstorming` | Explore requirements, lay out approaches, get user approval on design doc (`docs/superpowers/specs/`) before writing product code. |
| Turning an approved design into tasks | `writing-plans` | Break work into daily milestones so commits span 5+ distinct calendar days and `BUILD_LOG.md` stays accurate. |
| Implementing a plan step-by-step | `executing-plans` / `subagent-driven-development` | Execute tasks cleanly; dispatch parallel agents (`dispatching-parallel-agents`) only for truly independent subsystems. |
| Debugging any bug, schema failure, or test failure | `systematic-debugging` | Diagnose root cause before patching; log notable bugs for `RETRO.md` Question 1. |
| Reviewing code before committing/merging | `requesting-code-review` | Audit types, abstractions, no-double-counting invariants, and PII isolation. |
| Before claiming ANY task/CI/deploy is done | `verification-before-completion` | Run `lint`, `tsc --noEmit`, `vitest`, `next build`, and live checks; report only observed outputs. |

## 2. Domain Engineering Skills & MCPs
| Work Area | Skill / MCP | When & How to Apply |
| :--- | :--- | :--- |
| **Next.js 15, RSC, Performance & OG** | `vercel-react-best-practices` + **Context7 MCP** | Use when building App Router pages, `next/og` image routes, client/server boundaries, and optimizing bundle size for Lighthouse Performance ≥ 85. Query Context7 for up-to-date Next.js 15 APIs. |
| **Database, Schema, Rate Limits & Spend Cap** | `neon-drizzle` + **Context7 MCP** | Use when designing `src/db/schema.ts` (`reports`, `leads`, `rate_limits`, `llm_usage_daily`), Drizzle queries, atomic `ON CONFLICT` rate-limit/spend-cap updates, and Neon HTTP pooling. |
| **UI Polish, Charts & Audit Receipt** | `impeccable` / `design-taste-frontend` / `emil-design-eng` | Use when designing the Intake Form, Waste Waterfall SVG, API Efficiency Grade (`A–F`), Copy-Paste Fix Snippet, and Thermal Audit Receipt so the Results page is screenshot-worthy and accessible (WCAG AA). |
| **Architecture & Flow Diagrams** | `diagram-design` | Use when creating the Mermaid/ASCII system diagram and data-flow visuals for `ARCHITECTURE.md`. |
| **E2E Testing, A11y & Lighthouse** | `webapp-testing` + **Chrome DevTools MCP** | Use after `next build` / deployment to test form persistence, Plain-English fallback, shareable `/r/[slug]` routes, and verify **Lighthouse mobile ≥ 85 Perf / ≥ 90 A11y / ≥ 90 Best Practices**. |

## 3. Entrepreneurial & Documentation Skills (25% of Rubric)
| Deliverable File | Skill to Invoke | Exact Constraints to Enforce |
| :--- | :--- | :--- |
| `LANDING_COPY.md` & Results CTAs | `copywriting` | Hero ≤ 10 words, subheadline ≤ 25 words, crisp primary CTA, mocked social proof explicitly labeled as mocked, 5-question FAQ (including data storage & accuracy). |
| `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md` | `product-marketing` | Concrete job title + company stage, $0-budget 100-user plan in 30 days, Meterline-only channel, LTV/CAC & $1M ARR math, North Star + 3 input metrics (never DAU). |
| `CUSTOMER_CONVERSATIONS.md` | *(Human-only)* | **NEVER fabricate interviews.** Help the user prepare 10–15 min interview questions, then format their *real* notes & 3+ direct quotes per person. |

## 4. Strict File & Submission Checklist
Before final submission, verify all required root files exist and match the PDF spec exactly:
- Engineering: `README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md` (6 daily entries), `RETRO.md` (5 answers × 150–400 words), `TESTS.md` (≥ 8 tests), `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `.github/workflows/ci.yml`.
- Entrepreneurial: `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`.

