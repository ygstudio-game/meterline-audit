# Model Quality Tiers & Task Routing Justification

Every recommendation in **Meterline Audit** maps `(task_type, quality_requirement)` to a minimum eligible tier (`flagship`, `mid`, `small`) backed by public 2026 benchmarks, rather than a single flat score.

## Quality Tier Definitions
- **`flagship`:** Frontier reasoning, complex multi-file coding, and high-stakes agentic planning (`gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`, `deepseek-v4-pro`, `mistral-large-4`, `llama-3.3-70b-versatile`).
- **`mid`:** Production-grade daily chat, standard code generation, and RAG synthesis (`gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `mistral-small-4`, `deepseek-flash`, `llama-4-maverick-17b-128e-instruct`).
- **`small`:** High-volume classification, JSON extraction, short summarisation, and fast routing leaf calls (`gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `ministral-3-3b`, `llama-4-scout-17b-16e-instruct`, `llama-3.1-8b-instant`).

## Task-Type Tier Matrix

| Task Type | `must_stay_frontier` | `good_enough_is_fine` | `cheapest_that_works` | Benchmark / Source Basis |
| :--- | :--- | :--- | :--- | :--- |
| `code_generation` | `flagship` | `mid` | `mid` (or `small` for boilerplate) | SWE-bench Verified & LiveCodeBench (https://artificialanalysis.ai/evaluations/livecodebench, https://www.swebench.com/) |
| `agentic_multi_step` | `flagship` | `mid` (sticky session) | `mid` | Terminal-Bench / GDPval-AA; multi-turn loops kept sticky (`alphaEasy = 0`) to avoid KV cache-switching penalty |
| `rag_qa` | `flagship` | `mid` | `small` | Long-context retrieval & Arena Q&A rankings (https://lmarena.ai/) |
| `chat` | `flagship` | `mid` | `small` | LMSYS Chatbot Arena + RouteLLM `arXiv:2406.18665` (>85% savings on MT-Bench at 95% quality) |
| `summarisation` | `mid` | `small` | `small` | Artificial Analysis Intelligence Index; frontier reasoning tokens add latency/cost without ROUGE/faithfulness gains |
| `classification_extraction` | `mid` | `small` | `small` | Structured JSON/MMLU-Pro classification benchmarks (https://artificialanalysis.ai/) |

## Where Engineering Judgment Was Applied
1. **DeepSeek 3rd Tier:** DeepSeek consolidated its first-party API into `deepseek-v4-pro` and `deepseek-flash`. For the `small` tier under the DeepSeek family, we include the distilled 8B open-weight variant hosted on Groq (`llama-3.1-8b-instant` / `deepseek-r1-distill-llama-8b` class) and note this explicitly.
2. **Conservative Routing Split (`50%`):** While `lm-sys/RouteLLM` (`arXiv:2406.18665`) demonstrates up to 86% easy-query routing on MT-Bench (and 35–45% on GSM8K/MMLU) at 95% frontier quality, we default to a conservative **50% split** for `chat` and `rag_qa` under `good_enough_is_fine` so production teams never overestimate savings.
3. **Agentic Sticky-Session Guardrail:** For `agentic_multi_step`, we disable mid-loop model switching (`alphaEasy = 0`) because flipping model families mid-trajectory invalidates KV prompt caches and triggers repeated cache-write fees.

