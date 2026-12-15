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
});
