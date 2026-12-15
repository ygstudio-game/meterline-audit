import { describe, expect, it } from "vitest";
import {
  ParsedWorkloadResponseSchema,
  PlainEnglishRequestSchema,
  WorkloadInputSchema,
} from "@/lib/intake/schema";

describe("Intake & Plain-English Zod Schemas", () => {
  it("validates structured Plain-English LLM extraction with inferredFields", () => {
    const valid = ParsedWorkloadResponseSchema.safeParse({
      lines: [
        {
          id: "line-1",
          label: "Support Bot",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 40_000,
          avgInputTokens: 3_000,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixPct: 0.7,
          batchablePct: 0.0,
        },
      ],
      inferredFields: {
        "line-1": ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"],
      },
    });
    expect(valid.success).toBe(true);
  });

  it("rejects malformed LLM output, negative tokens, and out-of-bounds plain-English text", () => {
    expect(PlainEnglishRequestSchema.safeParse({ text: "too short" }).success).toBe(false);
    expect(
      PlainEnglishRequestSchema.safeParse({ text: "a".repeat(1501) }).success,
    ).toBe(false);

    const badWorkload = WorkloadInputSchema.safeParse({
      lines: [
        {
          id: "line-1",
          label: "Bad",
          modelId: "non-existent-model",
          requestsPerMonth: -5,
          avgInputTokens: 100,
          avgOutputTokens: 50,
          taskType: "chat",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixPct: 0.2,
          batchablePct: 0.1,
        },
      ],
    });
    expect(badWorkload.success).toBe(false);
  });
});
