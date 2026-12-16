# Automated Tests (`TESTS.md`)

Run all automated tests with:

\`\`\`bash
npm test
# or: npx vitest run
\`\`\`

**Current suite:** 9 test files, **27 passing tests** (minimum required: 8).

| Test File | Tests | What It Covers |
| :--- | :---: | :--- |
| `tests/cost-engine/models.test.ts` | 3 | Verifies all 6 providers × 3 tiers (`flagship`, `mid`, `small`), Dec 2026 rates & stackability flags, and frontier tier filtering. |
| `tests/cost-engine/calculator.test.ts` | 7 | Verifies baseline `C0` math, **zero double-counting invariant** (`ΣΔ === C0 - Cfinal`), cache minimum-prefix guard (`< 1024` tokens), long-context baseline parity (`> 272K`), Mistral/Groq non-stacking batch+cache, agentic sticky-session rule (`alphaEasy = 0`), Top-3 alternatives, and Efficiency Grade `A–F`. |
| `tests/intake/schema.test.ts` | 2 | Validates Plain-English extracted JSON + `inferredFields`, rejects malformed output, negative tokens, unknown models, and out-of-bounds text (`< 10` or `> 1500` chars). |
| `tests/intake/csv-import.test.ts` | 3 | Verifies deterministic OpenAI & Anthropic Console usage CSV parsing, cached token prefix ratios, `Inferred` field tagging, and malformed CSV rejection. |
| `tests/api/parse-workload.test.ts` | 4 | Verifies graceful fallback when `ENABLE_AI_INTAKE=false`, when `$4.50/day` spend cap is reached, worst-case spend logging on invalid JSON, and alias normalization (`gpt-4`, `classification`, `high`, `%`). |
| `tests/api/spot-check.test.ts` | 3 | Verifies Live Spot-Check prompt bounds (`10..600` chars), `$4.50/day` spend cap enforcement, and two-tier execution + spend logging. |
| `tests/security/spend-cap.test.ts` | 2 | Verifies soft circuit breaker (`>= $4.50/day` < `$5.00/day` hard ceiling) and bounded worst-case cost estimation for aborted calls. |
| `tests/reports/public-report.test.ts` | 1 | Proves `sanitizePublicReport()` strips `email`, `company`, `role`, and `ipHash` from public `/r/[slug]` payloads. |
| `tests/reports/price-alerts.test.ts` | 2 | Verifies Price-Change Alerts skip unchanged reports and email subscribers + update stored totals when optimized spend shifts `>= $5/mo` or `>= 5%`. |
