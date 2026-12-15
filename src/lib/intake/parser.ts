import { MODEL_CATALOG } from "@/lib/cost-engine/models";
import {
  checkSpendCap,
  estimateIntakeCostUsd,
  estimateWorstCaseIntakeUsd,
  recordLlmSpend,
} from "@/lib/security/spend-cap";
import {
  ParsedWorkloadResponseSchema,
  type ParsedWorkloadResponse,
} from "./schema";

export type ParseFallbackReason =
  | "ai_disabled"
  | "spend_cap_reached"
  | "timeout"
  | "upstream_error"
  | "invalid_output";

export type ParseWorkloadResult =
  | { fallback: false; data: ParsedWorkloadResponse }
  | { fallback: true; reason: ParseFallbackReason; message: string };

export const INTAKE_SYSTEM_PROMPT = `You are a strict JSON workload extractor for Meterline Audit.
Convert the user's plain-English LLM workload description into structured JSON matching the schema.
Available modelId values ONLY: ${MODEL_CATALOG.map((m) => m.id).join(", ")}.
Rules:
1. Map generic mentions (e.g. "GPT-4-class", "OpenAI flagship") to "gpt-6.3-astra"; "Claude Sonnet" -> "claude-sonnet-5-5"; "Haiku" -> "claude-haiku-5-5"; "Gemini Flash" -> "gemini-3.1-flash-lite".
2. Split distinct jobs into separate lines (e.g. support bot vs nightly batch).
3. If token counts, prefix share, or batchable share are not stated, infer conservative defaults and list those exact field names in inferredFields[line.id].
4. Output ONLY valid JSON: { "lines": [...], "inferredFields": { "<line.id>": ["fieldName"] } }.`;

export interface ParserDeps {
  aiEnabled?: boolean;
  apiKey?: string;
  model?: string;
  checkCap?: typeof checkSpendCap;
  recordSpend?: typeof recordLlmSpend;
  callLlm?: (prompt: string) => Promise<{
    rawText: string;
    inputTokens: number;
    outputTokens: number;
  }>;
}

async function defaultCallOpenAi(
  userText: string,
  apiKey: string,
  model: string,
): Promise<{ rawText: string; inputTokens: number; outputTokens: number }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 450,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: userText },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`OpenAI HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    return {
      rawText: json.choices?.[0]?.message?.content ?? "",
      inputTokens: json.usage?.prompt_tokens ?? 0,
      outputTokens: json.usage?.completion_tokens ?? 0,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function parsePlainEnglishWorkload(
  userText: string,
  deps: ParserDeps = {},
): Promise<ParseWorkloadResult> {
  const aiEnabled =
    deps.aiEnabled ?? process.env.ENABLE_AI_INTAKE !== "false";
  const apiKey = deps.apiKey ?? process.env.OPENAI_API_KEY ?? "";
  const model =
    deps.model ?? process.env.OPENAI_INTAKE_MODEL ?? "gpt-4.1-nano";

  if (!aiEnabled || !apiKey) {
    return {
      fallback: true,
      reason: "ai_disabled",
      message:
        "Plain-English AI intake is currently turned off. Please fill in the manual workload form below.",
    };
  }

  const checkCap = deps.checkCap ?? checkSpendCap;
  const recordSpend = deps.recordSpend ?? recordLlmSpend;

  const cap = await checkCap();
  if (!cap.allowed) {
    return {
      fallback: true,
      reason: "spend_cap_reached",
      message:
        "Daily AI parsing cap reached ($4.50/day circuit breaker). Use the manual form or 1-click presets below—all cost math is 100% deterministic.",
    };
  }

  let llmResult: { rawText: string; inputTokens: number; outputTokens: number };
  try {
    const caller =
      deps.callLlm ?? ((txt: string) => defaultCallOpenAi(txt, apiKey, model));
    llmResult = await caller(userText);
  } catch (err) {
    const worstCase = estimateWorstCaseIntakeUsd(userText.length, 450);
    await recordSpend(Math.ceil(userText.length / 3) + 400, 450, worstCase);
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      fallback: true,
      reason: isTimeout ? "timeout" : "upstream_error",
      message:
        "AI intake timed out or could not be reached. Please use the manual form below.",
    };
  }

  const actualUsd =
    llmResult.inputTokens > 0 || llmResult.outputTokens > 0
      ? estimateIntakeCostUsd(llmResult.inputTokens, llmResult.outputTokens)
      : estimateWorstCaseIntakeUsd(userText.length, 450);
  await recordSpend(llmResult.inputTokens, llmResult.outputTokens, actualUsd);

  try {
    const parsedJson = JSON.parse(llmResult.rawText);
    const validated = ParsedWorkloadResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        fallback: true,
        reason: "invalid_output",
        message:
          "AI output did not match the workload schema. Please review or enter fields manually below.",
      };
    }
    return { fallback: false, data: validated.data };
  } catch {
    return {
      fallback: true,
      reason: "invalid_output",
      message:
        "AI returned invalid JSON. Falling back to the manual workload form.",
    };
  }
}
