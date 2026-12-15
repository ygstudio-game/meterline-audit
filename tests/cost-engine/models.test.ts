import { describe, expect, it } from "vitest";
import {
  MODEL_CATALOG,
  getEligibleModels,
  getModelById,
} from "@/lib/cost-engine/models";

describe("Canonical Model Catalog & Quality Tiers", () => {
  it("covers all 6 required providers with flagship, mid, and small tiers", () => {
    const providers = [
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "groq",
    ] as const;

    for (const provider of providers) {
      const models = MODEL_CATALOG.filter((m) => m.provider === provider);
      expect(models.length).toBeGreaterThanOrEqual(3);
      expect(models.some((m) => m.tier === "flagship")).toBe(true);
      expect(models.some((m) => m.tier === "mid")).toBe(true);
      expect(models.some((m) => m.tier === "small")).toBe(true);
    }
  });

  it("enforces verified Dec 2026 rates and provider stackability flags", () => {
    const astra = getModelById("gpt-6.3-astra");
    expect(astra?.inputPerM).toBe(8.0);
    expect(astra?.outputPerM).toBe(40.0);
    expect(astra?.stacksBatchCache).toBe(true);

    const mistralLarge = getModelById("mistral-large-4");
    expect(mistralLarge?.inputPerM).toBe(0.7);
    expect(mistralLarge?.outputPerM).toBe(2.1);
    expect(mistralLarge?.stacksBatchCache).toBe(false);

    const mistralSmall = getModelById("mistral-small-4");
    expect(mistralSmall?.supportsCaching).toBe(false);
  });

  it("excludes small-tier models when quality is must_stay_frontier for code_generation", () => {
    const eligible = getEligibleModels("code_generation", "must_stay_frontier");
    expect(eligible.length).toBeGreaterThan(0);
    expect(eligible.every((m) => m.tier === "flagship")).toBe(true);
  });
});

