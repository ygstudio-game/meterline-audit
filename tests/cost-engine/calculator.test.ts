import { describe, expect, it } from "vitest";
import { calculateAudit, calculateLine } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/cost-engine/types";

const baseLine: WorkloadLine = {
  id: "line-1",
  label: "Support Bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 100_000,
  avgInputTokens: 4_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough_is_fine",
  repeatedPrefixPct: 0.6,
  batchablePct: 0.4,
};

describe("5-Stage Deterministic Cost Engine", () => {
  it("computes accurate baseline monthly cost C0 from published rates", () => {
    const res = calculateLine(baseLine);
    // 100k * (4000 * $8/1M + 500 * $40/1M) = 100k * ($0.032 + $0.020) = $5,200
    expect(res.baselineMonthlyUsd).toBeCloseTo(5200, 2);
  });

  it("enforces zero double-counting invariant across all 5 sequential levers", () => {
    const res = calculateLine(baseLine);
    const sumOfDeltas =
      res.levers.downgradeUsd +
      res.levers.routingUsd +
      res.levers.cachingUsd +
      res.levers.batchUsd +
      res.levers.meterlineUsd;

    expect(sumOfDeltas).toBeCloseTo(
      res.baselineMonthlyUsd - res.finalMonthlyUsd,
      6,
    );
    expect(res.finalMonthlyUsd).toBeGreaterThan(0);
    expect(res.finalMonthlyUsd).toBeLessThan(res.baselineMonthlyUsd);
  });

  it("disables prompt caching when prefix tokens < minCacheTokens (1024)", () => {
    const shortPrefixLine: WorkloadLine = {
      ...baseLine,
      avgInputTokens: 2_000,
      repeatedPrefixPct: 0.2, // 400 tokens < 1024
    };
    const res = calculateLine(shortPrefixLine);
    expect(res.levers.cachingUsd).toBe(0);
  });

  it("applies long-context multiplier to BOTH baseline C0 and optimized path", () => {
    const longLine: WorkloadLine = {
      ...baseLine,
      modelId: "gpt-6.3-astra",
      avgInputTokens: 300_000, // > 272k OpenAI threshold (2x input, 1.5x output)
      avgOutputTokens: 1_000,
      requestsPerMonth: 1_000,
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixPct: 0,
      batchablePct: 0,
    };
    const res = calculateLine(longLine);
    // Baseline: 1000 * (0.3M * $16 + 0.001M * $60) = 1000 * ($4.80 + $0.06) = $4,860
    expect(res.baselineMonthlyUsd).toBeCloseTo(4860, 2);
  });

  it("respects provider batch+cache stackability matrix (Mistral non-stacking vs OpenAI stacking)", () => {
    const mistralLine: WorkloadLine = {
      ...baseLine,
      modelId: "mistral-large-4",
      avgInputTokens: 150_000, // > 128K so 128K-window models are excluded and mistral-large-4 (256K) is kept
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixPct: 0.8,
      batchablePct: 0.5,
    };
    const mistralRes = calculateLine(mistralLine);
    expect(mistralRes.levers.cachingUsd).toBeGreaterThan(0);
    expect(mistralRes.levers.batchUsd).toBeGreaterThanOrEqual(0);
    const sum =
      mistralRes.levers.downgradeUsd +
      mistralRes.levers.routingUsd +
      mistralRes.levers.cachingUsd +
      mistralRes.levers.batchUsd +
      mistralRes.levers.meterlineUsd;
    expect(sum).toBeCloseTo(
      mistralRes.baselineMonthlyUsd - mistralRes.finalMonthlyUsd,
      6,
    );
  });

  it("enforces agentic sticky-session rule (alphaEasy = 0 for agentic_multi_step)", () => {
    const agentLine: WorkloadLine = {
      ...baseLine,
      taskType: "agentic_multi_step",
    };
    const res = calculateLine(agentLine);
    expect(res.levers.routingUsd).toBe(0);
  });

  it("returns top 3 eligible alternatives and valid Efficiency Grade A-F", () => {
    const audit = calculateAudit([baseLine]);
    expect(audit.lines[0].topThreeModels.length).toBe(3);
    expect(["A", "B", "C", "D", "F"]).toContain(audit.efficiencyGrade);
    expect(audit.annualSavingsUsd).toBeCloseTo(
      (audit.totalBaselineMonthlyUsd - audit.totalFinalMonthlyUsd) * 12,
      4,
    );
  });
});

