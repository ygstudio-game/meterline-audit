import { z } from "zod";
import { getModelById } from "@/lib/cost-engine/models";
import {
  checkSpendCap,
  estimateIntakeCostUsd,
  estimateWorstCaseIntakeUsd,
  recordLlmSpend,
} from "@/lib/security/spend-cap";

export const SpotCheckRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(10, "Enter at least 10 characters to spot-check.")
    .max(600, "Spot-check prompts are capped at 600 characters."),
  currentModelId: z.string().min(1).max(80),
  recommendedModelId: z.string().min(1).max(80),
  currentApiKey: z.string().trim().max(256).optional(),
  recommendedApiKey: z.string().trim().max(256).optional(),
  currentByokModel: z.string().trim().max(80).optional(),
  recommendedByokModel: z.string().trim().max(80).optional(),
});

export interface SpotCheckSideResult {
  label: string;
  executedModel: string;
  text: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  estimatedCallUsd: number;
}

export type SpotCheckResponse =
  | {
      ok: true;
      current: SpotCheckSideResult;
      recommended: SpotCheckSideResult;
      note: string;
    }
  | {
      ok: false;
      reason: "ai_disabled" | "spend_cap_reached" | "upstream_error";
      message: string;
    };

export interface SpotCheckDeps {
  aiEnabled?: boolean;
  geminiApiKey?: string;
  checkCap?: typeof checkSpendCap;
  recordSpend?: typeof recordLlmSpend;
  callGeminiTier?: (
    prompt: string,
    tierModel: string,
    apiKey: string,
  ) => Promise<{
    text: string;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
  }>;
}

async function defaultCallGeminiTier(
  prompt: string,
  tierModel: string,
  apiKey: string,
): Promise<{
  text: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  const started = Date.now();

  try {
    const callOnce = (targetModel: string) =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: "Answer concisely in under 120 words." }],
            },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 512,
            },
          }),
          signal: controller.signal,
        },
      );

    let res = await callOnce(tierModel);
    if (res.status === 503 || res.status === 429) {
      const fallbackModel = tierModel.includes("lite")
        ? "gemini-flash-lite-latest"
        : "gemini-flash-latest";
      await new Promise((r) => setTimeout(r, 400));
      res = await callOnce(fallbackModel);
    }

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
      };
    };

    return {
      text: json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "",
      inputTokens: json.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: json.usageMetadata?.candidatesTokenCount ?? 0,
      latencyMs: Math.max(1, Date.now() - started),
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callOpenAiCompatible(
  endpoint: string,
  model: string,
  prompt: string,
  apiKey: string,
): Promise<{
  text: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  const started = Date.now();
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 512,
        messages: [
          { role: "system", content: "Answer concisely in under 120 words." },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    return {
      text: json.choices?.[0]?.message?.content?.trim() ?? "",
      inputTokens: json.usage?.prompt_tokens ?? 0,
      outputTokens: json.usage?.completion_tokens ?? 0,
      latencyMs: Math.max(1, Date.now() - started),
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callAnthropicWithKey(
  model: string,
  prompt: string,
  apiKey: string,
): Promise<{
  text: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  const started = Date.now();
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 512,
        system: "Answer concisely in under 120 words.",
        messages: [{ role: "user", content: prompt }],
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
    const json = (await res.json()) as {
      content?: Array<{ text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    return {
      text: json.content?.[0]?.text?.trim() ?? "",
      inputTokens: json.usage?.input_tokens ?? 0,
      outputTokens: json.usage?.output_tokens ?? 0,
      latencyMs: Math.max(1, Date.now() - started),
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callWithByok(
  provider: string,
  modelId: string,
  prompt: string,
  apiKey: string,
) {
  if (provider === "google" || provider === "gemini") {
    return defaultCallGeminiTier(prompt, modelId, apiKey);
  }
  if (provider === "anthropic") {
    return callAnthropicWithKey(modelId, prompt, apiKey);
  }
  const endpoints: Record<string, string> = {
    openai: "https://api.openai.com/v1/chat/completions",
    mistral: "https://api.mistral.ai/v1/chat/completions",
    deepseek: "https://api.deepseek.com/v1/chat/completions",
    groq: "https://api.groq.com/openai/v1/chat/completions",
  };
  const endpoint = endpoints[provider] ?? endpoints.openai;
  return callOpenAiCompatible(endpoint, modelId, prompt, apiKey);
}

function computeCallCostUsd(
  modelId: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const model = getModelById(modelId);
  if (!model) return 0;
  return (
    (Math.max(0, inputTokens) * model.inputPerM +
      Math.max(0, outputTokens) * model.outputPerM) /
    1_000_000
  );
}

export async function runLiveSpotCheck(
  input: z.infer<typeof SpotCheckRequestSchema>,
  deps: SpotCheckDeps = {},
): Promise<SpotCheckResponse> {
  const aiEnabled =
    deps.aiEnabled ?? process.env.ENABLE_AI_INTAKE !== "false";
  const geminiApiKey = deps.geminiApiKey ?? process.env.GEMINI_API_KEY;

  if (!aiEnabled || !geminiApiKey) {
    return {
      ok: false,
      reason: "ai_disabled",
      message:
        "Live Spot-Check requires a server GEMINI_API_KEY and ENABLE_AI_INTAKE=true.",
    };
  }

  const checkCap = deps.checkCap ?? checkSpendCap;
  const recordSpend = deps.recordSpend ?? recordLlmSpend;
  const callGeminiTier = deps.callGeminiTier ?? defaultCallGeminiTier;

  const cap = await checkCap();
  if (!cap.allowed) {
    return {
      ok: false,
      reason: "spend_cap_reached",
      message:
        "Daily LLM demo cap ($4.50/day) reached. Deterministic cost math remains 100% available.",
    };
  }

  const currentCatalog = getModelById(input.currentModelId);
  const recCatalog = getModelById(input.recommendedModelId);

  const hasCurrentByok = Boolean(input.currentApiKey && currentCatalog);
  const hasRecByok = Boolean(input.recommendedApiKey && recCatalog);

  const currentTier = hasCurrentByok
    ? (input.currentByokModel || input.currentModelId)
    : "gemini-3.6-flash";
  const recommendedTier = hasRecByok
    ? (input.recommendedByokModel || input.recommendedModelId)
    : "gemini-3.1-flash-lite";

  const [leftSettled, rightSettled] = await Promise.allSettled([
    hasCurrentByok && currentCatalog
      ? callWithByok(
          currentCatalog.provider,
          currentTier,
          input.prompt,
          input.currentApiKey!,
        )
      : callGeminiTier(input.prompt, currentTier, geminiApiKey),
    hasRecByok && recCatalog
      ? callWithByok(
          recCatalog.provider,
          recommendedTier,
          input.prompt,
          input.recommendedApiKey!,
        )
      : callGeminiTier(input.prompt, recommendedTier, geminiApiKey),
  ]);

  const worstCase = estimateWorstCaseIntakeUsd(input.prompt.length, 512);

  if (leftSettled.status !== "fulfilled" || rightSettled.status !== "fulfilled") {
    await recordSpend(0, 512, worstCase * 2).catch(() => {});
    const rawErr =
      leftSettled.status === "rejected"
        ? String(leftSettled.reason)
        : rightSettled.status === "rejected"
          ? String(rightSettled.reason)
          : "";
    console.error("Live Spot-Check upstream error:", rawErr);

    const statusMatch = rawErr.match(/HTTP\s+(\d{3})/i);
    const httpCode = statusMatch?.[1];
    let message =
      "Upstream API error or network failure. This is an upstream provider limit/error, not a calculator bug. Try again or paste your own BYOK key above.";

    if (rawErr.includes("401") || rawErr.includes("403")) {
      message =
        "Provider rejected your BYOK key (HTTP 401/403). Check the key or leave BYOK blank to use the built-in Gemini demo.";
    } else if (rawErr.includes("404")) {
      message =
        "Model ID not found on your BYOK account (HTTP 404). Enter an active Model ID Override in the BYOK panel.";
    } else if (
      rawErr.includes("429") ||
      rawErr.toLowerCase().includes("rate limit") ||
      rawErr.includes("RESOURCE_EXHAUSTED")
    ) {
      message =
        "Upstream API rate limit or free-tier quota exceeded (HTTP 429). Wait a few seconds and retry, or paste your own API key in the BYOK panel.";
    } else if (
      httpCode === "500" ||
      httpCode === "502" ||
      httpCode === "503"
    ) {
      message = `Upstream AI provider is temporarily overloaded (HTTP ${httpCode}). Try again shortly or paste your own API key in the BYOK panel.`;
    } else if (
      rawErr.includes("AbortError") ||
      rawErr.toLowerCase().includes("aborted") ||
      rawErr.toLowerCase().includes("timeout")
    ) {
      message =
        "Upstream model request timed out after 45s. Try a shorter prompt or paste your own API key in the BYOK panel.";
    } else if (httpCode) {
      message = `Upstream AI provider returned HTTP ${httpCode} (API usage/request limit). Try again or paste your own API key in the BYOK panel.`;
    }

    return {
      ok: false,
      reason: "upstream_error",
      message,
    };
  }

  const left = leftSettled.value;
  const right = rightSettled.value;

  const totalIn = left.inputTokens + right.inputTokens;
  const totalOut = left.outputTokens + right.outputTokens;
  const actualOrWorstUsd =
    totalIn > 0 || totalOut > 0
      ? estimateIntakeCostUsd(totalIn, totalOut)
      : worstCase * 2;
  await recordSpend(totalIn, totalOut, actualOrWorstUsd).catch(() => {});

  return {
    ok: true,
    current: {
      label: hasCurrentByok
        ? `${currentCatalog?.name ?? currentTier} (Live BYOK)`
        : currentCatalog
          ? `${currentTier} (priced at ${currentCatalog.name})`
          : currentTier,
      executedModel: currentTier,
      text: left.text || "(Empty response)",
      inputTokens: left.inputTokens,
      outputTokens: left.outputTokens,
      latencyMs: left.latencyMs,
      estimatedCallUsd: computeCallCostUsd(
        input.currentModelId,
        left.inputTokens,
        left.outputTokens,
      ),
    },
    recommended: {
      label: hasRecByok
        ? `${recCatalog?.name ?? recommendedTier} (Live BYOK)`
        : recCatalog
          ? `${recommendedTier} (priced at ${recCatalog.name})`
          : recommendedTier,
      executedModel: recommendedTier,
      text: right.text || "(Empty response)",
      inputTokens: right.inputTokens,
      outputTokens: right.outputTokens,
      latencyMs: right.latencyMs,
      estimatedCallUsd: computeCallCostUsd(
        input.recommendedModelId,
        right.inputTokens,
        right.outputTokens,
      ),
    },
    note:
      hasCurrentByok && hasRecByok
        ? `Executed live via your BYOK keys (${currentTier} vs. ${recommendedTier}). User-provided keys are memory-only and never saved or logged.`
        : hasCurrentByok || hasRecByok
          ? `Executed live (${currentTier} vs. ${recommendedTier}). Providers without a BYOK key ran on the server Gemini demo key. User keys stay in memory only.`
          : `Server only holds a Gemini demo key, so this ran on ${currentTier} vs. ${recommendedTier} (priced at ${currentCatalog?.name ?? input.currentModelId} vs. ${recCatalog?.name ?? input.recommendedModelId}). Paste your own API keys above to run those models directly.`,
  };
}

