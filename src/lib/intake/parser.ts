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
Convert the user's plain-English LLM workload description into structured JSON matching the exact schema.
Allowed modelId values ONLY: ${MODEL_CATALOG.map((m) => m.id).join(", ")}.
Allowed taskType values ONLY: "chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multi_step".
Allowed qualityRequirement values ONLY: "must_stay_frontier", "good_enough_is_fine", "cheapest_that_works".
Rules:
1. Map generic mentions (e.g. "GPT-4-class", "OpenAI flagship") to "gpt-6.3-astra"; "Claude Sonnet" -> "claude-sonnet-5-5"; "Haiku" -> "claude-haiku-5-5"; "Gemini Flash" -> "gemini-3.1-flash-lite".
2. Split distinct jobs into separate lines (e.g. support bot vs nightly batch).
3. repeatedPrefixPct and batchablePct MUST be decimals between 0 and 1 (e.g. 0.7 for 70%).
4. If token counts, prefix share, or batchable share are not stated, infer conservative defaults and list those exact field names in inferredFields[line.id].
5. If the user text is NOT about an LLM/AI API workload, return {"lines":[],"inferredFields":{}}.
6. Output ONLY valid JSON: { "lines": [{ "id": "line-1", "label": "...", "modelId": "gpt-6.3-astra", "requestsPerMonth": 40000, "avgInputTokens": 3000, "avgOutputTokens": 400, "taskType": "chat", "qualityRequirement": "good_enough_is_fine", "repeatedPrefixPct": 0.7, "batchablePct": 0 }], "inferredFields": { "line-1": ["avgInputTokens"] } }.`;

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

async function defaultCallGemini(
  userText: string,
  apiKey: string,
  model: string,
): Promise<{ rawText: string; inputTokens: number; outputTokens: number }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const bodyStr = JSON.stringify({
      systemInstruction: { parts: [{ text: INTAKE_SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 1000,
        responseMimeType: "application/json",
      },
    });

    const callOnce = (targetModel: string) =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: bodyStr,
          signal: controller.signal,
        },
      );

    let res = await callOnce(model);
    if (res.status === 503 || res.status === 429) {
      await new Promise((r) => setTimeout(r, 400));
      res = await callOnce("gemini-flash-lite-latest");
    }

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
      };
    };

    return {
      rawText: json.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
      inputTokens: json.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: json.usageMetadata?.candidatesTokenCount ?? 0,
    };
  } finally {
    clearTimeout(timeout);
  }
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
  const geminiKey = deps.apiKey ? "" : (process.env.GEMINI_API_KEY ?? "");
  const openAiKey = deps.apiKey ?? process.env.OPENAI_API_KEY ?? "";
  const useGemini = Boolean(geminiKey);
  const activeKey = useGemini ? geminiKey : openAiKey;

  const model =
    deps.model ??
    (useGemini
      ? (process.env.GEMINI_INTAKE_MODEL ?? "gemini-3.1-flash-lite")
      : (process.env.OPENAI_INTAKE_MODEL ?? "gpt-4.1-nano"));

  if (!aiEnabled || !activeKey) {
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
        "Daily AI parsing cap reached ($4.50/day circuit breaker). Use the manual form or 1-click presets below. All cost math is 100% deterministic.",
    };
  }

  let llmResult: { rawText: string; inputTokens: number; outputTokens: number };
  try {
    const caller =
      deps.callLlm ??
      ((txt: string) =>
        useGemini
          ? defaultCallGemini(txt, activeKey, model)
          : defaultCallOpenAi(txt, activeKey, model));
    llmResult = await caller(userText);
  } catch (err) {
    console.error("AI intake call failed:", err);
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

const VALID_MODEL_IDS = new Set(MODEL_CATALOG.map((m) => m.id));

function normalizeModelId(raw: unknown): string {
  const s = String(raw ?? "").toLowerCase().trim();
  if (VALID_MODEL_IDS.has(s)) return s;
  if (s.includes("gpt-4o-mini") || s.includes("luna")) return "gpt-6-luna";
  if (s.includes("gpt-4") || s.includes("gpt-5") || s.includes("astra"))
    return "gpt-6.3-astra";
  if (s.includes("sol")) return "gpt-6.2-sol";
  if (s.includes("opus")) return "claude-opus-5-5";
  if (s.includes("sonnet")) return "claude-sonnet-5-5";
  if (s.includes("haiku")) return "claude-haiku-5-5";
  if (s.includes("flash-lite") || s.includes("flash"))
    return "gemini-3.1-flash-lite";
  if (s.includes("gemini")) return "gemini-4-carbon";
  if (s.includes("mistral") && s.includes("small")) return "mistral-small-4";
  if (s.includes("mistral")) return "mistral-large-4";
  if (s.includes("deepseek") && s.includes("flash")) return "deepseek-flash";
  if (s.includes("deepseek")) return "deepseek-v4-pro";
  if (s.includes("llama") && s.includes("8b")) return "llama-3.1-8b-instant";
  if (s.includes("llama")) return "llama-3.3-70b-versatile";
  return "gpt-6.3-astra";
}

function normalizeTaskType(raw: unknown): string {
  const s = String(raw ?? "").toLowerCase().trim();
  if (
    s === "chat" ||
    s === "classification_extraction" ||
    s === "summarisation" ||
    s === "code_generation" ||
    s === "rag_qa" ||
    s === "agentic_multi_step"
  ) {
    return s;
  }
  if (s.includes("class") || s.includes("extract") || s.includes("tag"))
    return "classification_extraction";
  if (s.includes("summar")) return "summarisation";
  if (s.includes("code") || s.includes("program")) return "code_generation";
  if (s.includes("rag") || s.includes("qa") || s.includes("q&a"))
    return "rag_qa";
  if (s.includes("agent")) return "agentic_multi_step";
  return "chat";
}

function normalizeQuality(raw: unknown): string {
  const s = String(raw ?? "").toLowerCase().trim();
  if (
    s === "must_stay_frontier" ||
    s === "good_enough_is_fine" ||
    s === "cheapest_that_works"
  ) {
    return s;
  }
  if (s.includes("frontier") || s === "high" || s === "best")
    return "must_stay_frontier";
  if (s.includes("cheap") || s === "low" || s === "economy")
    return "cheapest_that_works";
  return "good_enough_is_fine";
}

function normalizeFraction(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n > 1 && n <= 100) return n / 100;
  return Math.min(1, n);
}

function normalizeLlmExtraction(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const obj = raw as Record<string, unknown>;
  const rawLines = Array.isArray(obj.lines)
    ? obj.lines
    : Array.isArray(raw)
      ? raw
      : null;
  if (!rawLines) return raw;

  const inferredRaw =
    obj.inferredFields && typeof obj.inferredFields === "object"
      ? (obj.inferredFields as Record<string, unknown>)
      : {};
  const inferredFields: Record<string, string[]> = {};

  const lines = rawLines.map((item, idx) => {
    if (!item || typeof item !== "object") return item;
    const l = item as Record<string, unknown>;
    const id = typeof l.id === "string" && l.id.trim() ? l.id : `line-${idx + 1}`;
    const prevInf = Array.isArray(inferredRaw[id])
      ? (inferredRaw[id] as unknown[]).map(String)
      : [];
    const normalizedModel = normalizeModelId(l.modelId);
    if (normalizedModel !== l.modelId && !prevInf.includes("modelId")) {
      prevInf.push("modelId");
    }
    inferredFields[id] = prevInf;

    return {
      id,
      label:
        typeof l.label === "string" && l.label.trim()
          ? l.label.trim()
          : `Workload #${idx + 1}`,
      modelId: normalizedModel,
      requestsPerMonth: Number(l.requestsPerMonth),
      avgInputTokens: Math.round(Number(l.avgInputTokens)),
      avgOutputTokens: Math.round(Number(l.avgOutputTokens)),
      taskType: normalizeTaskType(l.taskType),
      qualityRequirement: normalizeQuality(l.qualityRequirement),
      repeatedPrefixPct: normalizeFraction(l.repeatedPrefixPct),
      batchablePct: normalizeFraction(l.batchablePct),
    };
  });

  return { lines, inferredFields };
}

  try {
    const parsedJson = JSON.parse(llmResult.rawText);
    const normalized = normalizeLlmExtraction(parsedJson);
    const validated = ParsedWorkloadResponseSchema.safeParse(normalized);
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
