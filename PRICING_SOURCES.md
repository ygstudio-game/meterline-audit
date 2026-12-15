# Pricing Sources — Meterline Audit

All per-1M-token USD prices in `src/lib/cost-engine/models.ts` were verified against official provider documentation on **2026-12-15**.

## OpenAI
- `gpt-6.3-astra`: input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
- `gpt-6.2-sol`: input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
- `gpt-6-luna`: input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
- Prompt caching: write 1.25x (30m) or 2.50x (12h) / read 0.05x–0.10x ($0.40 on Astra, $0.10 on Sol, $0.01 on Luna) — https://openai.com/api/pricing/ — checked 2026-12-15
- Batch API: 50% off input & output (stacks with prompt caching) — https://platform.openai.com/docs/guides/batch — checked 2026-12-15
- Long context (>272K tokens): 2.0x input / 1.5x output — https://openai.com/api/pricing/ — checked 2026-12-15

## Anthropic
- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- `claude-haiku-5-5`: input $0.10 / output $0.50 per 1M tokens (<=100K); $0.50 / $2.50 (>100K) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Prompt caching: write 1.25x (5m) or 2.0x (1h) / read 0.05x (Opus/Sonnet) or 0.10x (Haiku) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Batch API: 50% off (stacks with prompt caching) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15

## Google (Gemini)
- `gemini-4-carbon`: input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- `gemini-4-hydrogen`: input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- `gemini-3.1-flash-lite`: input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- Prompt caching: Gemini 4 uses implicit caching ($0 write/storage, 0.05x read); Gemini 3.1 Flash-Lite explicit cache read 0.10x ($0.025) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- Batch API: 50% off (stacks with context caching) — https://ai.google.dev/gemini-api/docs/batch-api — checked 2026-12-15

## Mistral AI
- `mistral-large-4`: input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-15
- `mistral-small-4`: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-15
- `ministral-3-3b`: input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-15
- Prompt caching: write $0 / read 0.10x ($0.07 on Large 4; not listed for Small 4) — https://mistral.ai/pricing — checked 2026-12-15
- Batch API: 50% off (does NOT stack with prompt caching) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-15

## DeepSeek
- `deepseek-v4-pro`: Peak input $1.32 / output $3.96 per 1M tokens (Off-Peak 50% off: $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
- `deepseek-flash`: Peak input $0.30 / output $1.20 per 1M tokens (Off-Peak 50% off: $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
- `deepseek-r1-distill-llama-8b` (hosted economy open-weight variant via Groq): input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing — checked 2026-12-15
- Prompt caching: write $0 / read ~98% off ($0.044 V4-Pro, $0.006 Flash); stacks with 50% Off-Peak window — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15

## Hosted Open-Weight (Groq)
- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing — checked 2026-12-15
- `llama-4-maverick-17b-128e-instruct`: input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing — checked 2026-12-15
- `llama-4-scout-17b-16e-instruct`: input $0.11 / output $0.34 per 1M tokens — https://groq.com/pricing — checked 2026-12-15
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing — checked 2026-12-15
- Prompt caching: 50% off read; Batch API: 50% off (does NOT stack with caching) — https://groq.com/pricing — checked 2026-12-15

