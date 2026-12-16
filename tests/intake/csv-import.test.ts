import { describe, expect, it } from "vitest";
import { parseUsageCsv, SAMPLE_USAGE_CSV } from "@/lib/intake/csv-import";

describe("OpenAI & Anthropic Usage CSV Import", () => {
  it("parses OpenAI usage CSV with cached tokens and request counts", () => {
    const res = parseUsageCsv(SAMPLE_USAGE_CSV);
    expect(res.providerDetected).toBe("openai");
    expect(res.rowCount).toBe(3);
    expect(res.lines).toHaveLength(3);

    const astra = res.lines[0];
    expect(astra.modelId).toBe("gpt-6.3-astra");
    expect(astra.requestsPerMonth).toBe(42_000);
    expect(astra.avgInputTokens).toBe(3_000);
    expect(astra.avgOutputTokens).toBe(400);
    expect(astra.repeatedPrefixPct).toBeCloseTo(0.7, 2);
  });

  it("parses Anthropic Console usage CSV with no_cache + cache_read columns", () => {
    const anthropicCsv = [
      "usage_date_utc,model_version,usage_input_tokens_no_cache,usage_input_tokens_cache_read,usage_output_tokens",
      "2026-12-10,claude-3-5-sonnet-20241022,1000000,1000000,200000",
      "2026-12-11,claude-3-5-haiku-20241022,4000000,0,500000",
    ].join("\n");

    const res = parseUsageCsv(anthropicCsv);
    expect(res.providerDetected).toBe("anthropic");
    expect(res.lines).toHaveLength(2);
    expect(res.lines[0].modelId).toBe("claude-sonnet-5-5");
    expect(res.lines[0].repeatedPrefixPct).toBe(0.5);
    expect(res.lines[1].modelId).toBe("claude-haiku-5-5");
    expect(res.inferredFields[res.lines[0].id]).toContain("requestsPerMonth");
  });

  it("rejects malformed CSV missing a model column", () => {
    expect(() => parseUsageCsv("date,tokens\n2026-12-10,1000")).toThrow(
      /Missing model column/i,
    );
  });
});

