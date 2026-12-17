import { describe, expect, it, vi } from "vitest";
import { calculateAudit } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/cost-engine/types";
import { evaluatePriceAlerts } from "@/lib/reports/price-alerts";

const SAMPLE_LINES: WorkloadLine[] = [
  {
    id: "line-1",
    label: "Support Chat",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough_is_fine",
    repeatedPrefixPct: 0.5,
    batchablePct: 0.1,
  },
];

describe("Price-Change Alerts", () => {
  it("skips sending emails when optimized spend is unchanged", async () => {
    const baseline = calculateAudit(SAMPLE_LINES);
    const notify = vi.fn(async () => "sent" as const);
    const persistUpdate = vi.fn(async () => {});

    const summary = await evaluatePriceAlerts(
      [
        {
          reportId: 1,
          slug: "abc12345",
          email: "eng@acme.com",
          inputJson: SAMPLE_LINES,
          previousResultJson: baseline,
        },
      ],
      {
        baseUrl: "https://meterline-audit.vercel.app",
        notify,
        persistUpdate,
      },
    );

    expect(summary).toEqual({ checked: 1, changed: 0, emailed: 0 });
    expect(notify).not.toHaveBeenCalled();
    expect(persistUpdate).not.toHaveBeenCalled();
  });

  it("emails subscriber and updates stored report when spend shifts >= $5/mo", async () => {
    const currentAudit = calculateAudit(SAMPLE_LINES);
    const olderAudit = {
      ...currentAudit,
      totalFinalMonthlyUsd: currentAudit.totalFinalMonthlyUsd + 40,
    };

    const notify = vi.fn(async () => "sent" as const);
    const persistUpdate = vi.fn(async () => {});

    const summary = await evaluatePriceAlerts(
      [
        {
          reportId: 7,
          slug: "xyz98765",
          email: "cto@acme.com",
          inputJson: SAMPLE_LINES,
          previousResultJson: olderAudit,
        },
      ],
      {
        baseUrl: "https://meterline-audit.vercel.app",
        notify,
        persistUpdate,
      },
    );

    expect(summary).toEqual({ checked: 1, changed: 1, emailed: 1 });
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "cto@acme.com",
        reportUrl: "https://meterline-audit.vercel.app/r/xyz98765",
      }),
    );
    expect(persistUpdate).toHaveBeenCalledWith(7, currentAudit);
  });
});

