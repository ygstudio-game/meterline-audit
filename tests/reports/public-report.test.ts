import { describe, expect, it } from "vitest";
import { sanitizePublicReport } from "@/lib/reports/public-report";

describe("Public Report PII Stripping", () => {
  it("strips email, company, role, and ipHash from public report payloads", () => {
    const raw = {
      slug: "abc12345",
      inputJson: [],
      resultJson: {
        lines: [],
        totalBaselineMonthlyUsd: 5000,
        totalPreMeterlineMonthlyUsd: 2000,
        totalFinalMonthlyUsd: 1600,
        totalMonthlySavingsUsd: 3400,
        annualSavingsUsd: 40800,
        savingsPct: 0.68,
        efficiencyGrade: "D" as const,
        levers: {
          downgradeUsd: 2000,
          routingUsd: 500,
          cachingUsd: 300,
          batchUsd: 200,
          meterlineUsd: 400,
        },
        topFixSnippet: {
          title: "Test",
          lever: "Caching",
          language: "typescript",
          code: "// test",
        },
      },
      createdAt: new Date("2026-12-15T00:00:00Z"),
      // Simulate accidental PII leakage on raw object
      email: "founder@secretcorp.com",
      company: "SecretCorp Inc",
      role: "CTO",
      ipHash: "deadbeef",
    };

    const sanitized = sanitizePublicReport(raw as never);
    const serialized = JSON.stringify(sanitized);

    expect(serialized).not.toContain("founder@secretcorp.com");
    expect(serialized).not.toContain("SecretCorp Inc");
    expect(serialized).not.toContain("deadbeef");
    expect(sanitized.slug).toBe("abc12345");
    expect(sanitized.result.annualSavingsUsd).toBe(40800);
  });
});

