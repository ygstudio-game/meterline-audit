# LLM Prompts & Schema Validation (`PROMPTS.md`)

**Important:** The LLM is used **only** for Plain-English intake extraction (`POST /api/parse-workload`). Zero AI is used in cost calculation, model selection, or recommendations.

## System Prompt (Production)
Defined in `src/lib/intake/parser.ts` (`INTAKE_SYSTEM_PROMPT`):

\`\`\`text
You are a strict JSON workload extractor for Meterline Audit.
Convert the user's plain-English LLM workload description into structured JSON matching the schema.
Available modelId values ONLY: gpt-6.3-astra, gpt-6.2-sol, gpt-6-luna, claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5, gemini-4-carbon, gemini-4-hydrogen, gemini-3.1-flash-lite, mistral-large-4, mistral-small-4, ministral-3-3b, deepseek-v4-pro, deepseek-flash, deepseek-r1-distill-llama-8b, llama-3.3-70b-versatile, llama-4-maverick-17b-128e-instruct, llama-4-scout-17b-16e-instruct, llama-3.1-8b-instant.
Rules:
1. Map generic mentions (e.g. "GPT-4-class", "OpenAI flagship") to "gpt-6.3-astra"; "Claude Sonnet" -> "claude-sonnet-5-5"; "Haiku" -> "claude-haiku-5-5"; "Gemini Flash" -> "gemini-3.1-flash-lite".
2. Split distinct jobs into separate lines (e.g. support bot vs nightly batch).
3. If token counts, prefix share, or batchable share are not stated, infer conservative defaults and list those exact field names in inferredFields[line.id].
4. Output ONLY valid JSON: { "lines": [...], "inferredFields": { "<line.id>": ["fieldName"] } }.
\`\`\`

## Output Schema (Zod)
Validated strictly in `src/lib/intake/schema.ts` (`ParsedWorkloadResponseSchema`):
- `lines[]`: `id`, `label`, `modelId` (must exist in `MODEL_CATALOG`), `requestsPerMonth` (`>0`), `avgInputTokens` (`1..2M`), `avgOutputTokens` (`1..500K`), `taskType` (6 enums), `qualityRequirement` (3 enums), `repeatedPrefixPct` (`0..1`), `batchablePct` (`0..1`).
- `inferredFields`: `Record<string, string[]>` so the UI marks inferred values with an `Inferred` badge before cost calculation.

## Why It Was Written This Way & What Failed Earlier
1. **Enum Hallucination Fix:** Early drafts allowed free-text model names, causing the parser to emit `"gpt-4-turbo"` or `"claude-3-sonnet"` which broke catalog lookups. Injecting the exact `MODEL_CATALOG` ID list + explicit mapping rules fixed this.
2. **Inferred Token Transparency:** Early prompts silently guessed `avgInputTokens = 1000` without flagging it. Adding `inferredFields` lets the UI highlight guessed numbers for user review *before* calculating spend.
3. **Worst-Case Spend Accounting:** Aborted/timed-out calls return no `usage` tokens; `parser.ts` logs worst-case `(maxOutputTokens * outputRate)` to `llm_usage_daily` so the `<= $5.00/day` cap cannot be bypassed.
