import { describe, expect, it, vi } from "vitest";
import { parsePlainEnglishWorkload } from "@/lib/intake/parser";

describe("Plain-English Intake Parser & Fallback Safety", () => {
  it("returns graceful fallback when AI is disabled (ENABLE_AI_INTAKE=false)", async () => {
    const res = await parsePlainEnglishWorkload(
      "We run 40k support chats per month on GPT-6.3 Astra with a long system prompt.",
      {
        aiEnabled: false,
        apiKey: "",
        checkCap: async () => ({ allowed: true, spentUsd: 0, requests: 0 }),
        recordSpend: vi.fn(),
      },
    );
    expect(res.fallback).toBe(true);
    if (res.fallback) {
      expect(res.reason).toBe("ai_disabled");
    }
  });

  it("blocks LLM call and returns fallback when daily spend cap ($4.50) is reached", async () => {
    const recordSpend = vi.fn();
    const res = await parsePlainEnglishWorkload(
      "We run 40k support chats per month on GPT-6.3 Astra with a long system prompt.",
      {
        aiEnabled: true,
        apiKey: "test-key",
        checkCap: async () => ({ allowed: false, spentUsd: 4.5, requests: 120 }),
        recordSpend,
      },
    );
    expect(res.fallback).toBe(true);
    if (res.fallback) {
      expect(res.reason).toBe("spend_cap_reached");
    }
    expect(recordSpend).not.toHaveBeenCalled();
  });

  it("records worst-case spend and returns fallback when LLM returns invalid JSON", async () => {
    const recordSpend = vi.fn();
    const res = await parsePlainEnglishWorkload(
      "We run 40k support chats per month on GPT-6.3 Astra with a long system prompt.",
      {
        aiEnabled: true,
        apiKey: "test-key",
        checkCap: async () => ({ allowed: true, spentUsd: 0.1, requests: 5 }),
        recordSpend,
        callLlm: async () => ({ rawText: "{not valid json", inputTokens: 0, outputTokens: 0 }),
      },
    );
    expect(res.fallback).toBe(true);
    if (res.fallback) {
      expect(res.reason).toBe("invalid_output");
    }
    expect(recordSpend).toHaveBeenCalledTimes(1);
    expect(recordSpend.mock.calls[0][2]).toBeGreaterThan(0);
  });

  it("normalizes common LLM aliases (gpt-4, classification, high, 70%) into canonical schema", async () => {
    const res = await parsePlainEnglishWorkload(
      "We run 40k support chats per month on GPT-4 and a nightly classifier.",
      {
        aiEnabled: true,
        apiKey: "test-key",
        checkCap: async () => ({ allowed: true, spentUsd: 0.1, requests: 5 }),
        recordSpend: vi.fn(),
        callLlm: async () => ({
          rawText: JSON.stringify({
            lines: [
              {
                id: "line-1",
                label: "Support Bot",
                modelId: "gpt-4",
                requestsPerMonth: 40000,
                avgInputTokens: 3000,
                avgOutputTokens: 400,
                taskType: "classification",
                qualityRequirement: "high",
                repeatedPrefixPct: 70,
                batchablePct: 0,
              },
            ],
            inferredFields: { "line-1": ["avgInputTokens"] },
          }),
          inputTokens: 200,
          outputTokens: 120,
        }),
      },
    );
    expect(res.fallback).toBe(false);
    if (!res.fallback) {
      expect(res.data.lines[0].modelId).toBe("gpt-6.3-astra");
      expect(res.data.lines[0].taskType).toBe("classification_extraction");
      expect(res.data.lines[0].qualityRequirement).toBe("must_stay_frontier");
      expect(res.data.lines[0].repeatedPrefixPct).toBeCloseTo(0.7, 4);
      expect(res.data.inferredFields["line-1"]).toContain("modelId");
    }
  });
});
