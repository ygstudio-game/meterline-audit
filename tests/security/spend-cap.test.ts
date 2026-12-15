import { describe, expect, it } from "vitest";
import {
  estimateWorstCaseIntakeUsd,
  isSpendCapExceeded,
} from "@/lib/security/spend-cap";

describe("LLM Daily Spend Cap & Circuit Breaker", () => {
  it("triggers soft circuit breaker at >= $4.50/day to guarantee <= $5.00/day hard ceiling", () => {
    expect(isSpendCapExceeded(4.49, 4.5)).toBe(false);
    expect(isSpendCapExceeded(4.5, 4.5)).toBe(true);
    expect(isSpendCapExceeded(4.85, 4.5)).toBe(true);
  });

  it("computes positive bounded worst-case fallback cost for aborted/timed-out calls", () => {
    const worstCase = estimateWorstCaseIntakeUsd(1500, 450);
    expect(worstCase).toBeGreaterThan(0);
    expect(worstCase).toBeLessThan(0.01);
  });
});

