import { describe, expect, it, vi } from "vitest";
import {
  runLiveSpotCheck,
  SpotCheckRequestSchema,
} from "@/lib/spot-check/runner";

describe("Live Spot-Check", () => {
  it("validates prompt length bounds (10..600 chars)", () => {
    expect(
      SpotCheckRequestSchema.safeParse({
        prompt: "too short",
        currentModelId: "gpt-6.3-astra",
        recommendedModelId: "gpt-6.2-sol",
      }).success,
    ).toBe(false);

    expect(
      SpotCheckRequestSchema.safeParse({
        prompt: "Classify this support ticket into billing or bug.",
        currentModelId: "gpt-6.3-astra",
        recommendedModelId: "gpt-6.2-sol",
      }).success,
    ).toBe(true);
  });

  it("blocks execution when daily spend cap is reached", async () => {
    const res = await runLiveSpotCheck(
      {
        prompt: "Classify this support ticket into billing or bug.",
        currentModelId: "gpt-6.3-astra",
        recommendedModelId: "gpt-6.2-sol",
      },
      {
        aiEnabled: true,
        geminiApiKey: "test-key",
        checkCap: async () => ({ allowed: false, spentUsd: 4.5, requests: 99 }),
      },
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("spend_cap_reached");
    }
  });

  it("runs both tiers and records combined token spend", async () => {
    const recordSpend = vi.fn(async () => {});
    const res = await runLiveSpotCheck(
      {
        prompt: "Classify this support ticket into billing or bug.",
        currentModelId: "gpt-6.3-astra",
        recommendedModelId: "gpt-6-luna",
      },
      {
        aiEnabled: true,
        geminiApiKey: "test-key",
        checkCap: async () => ({ allowed: true, spentUsd: 0.1, requests: 2 }),
        recordSpend,
        callGeminiTier: async (_prompt, tierModel) => ({
          text: `{"category":"billing","model":"${tierModel}"}`,
          inputTokens: 30,
          outputTokens: 15,
          latencyMs: 120,
        }),
      },
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.current.executedModel).toBe("gemini-3.6-flash");
      expect(res.recommended.executedModel).toBe("gemini-3.1-flash-lite");
      expect(res.recommended.estimatedCallUsd).toBeLessThan(
        res.current.estimatedCallUsd,
      );
    }
    expect(recordSpend).toHaveBeenCalledTimes(1);
  });
});

