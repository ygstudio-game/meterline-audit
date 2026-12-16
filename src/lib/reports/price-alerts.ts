import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { leads, reports } from "@/db/schema";
import { calculateAudit } from "@/lib/cost-engine";
import type { AuditResult, WorkloadLine } from "@/lib/cost-engine/types";
import { sendPriceAlertEmail } from "@/lib/email/send-report";

export interface SavedAlertCandidate {
  reportId: number;
  slug: string;
  email: string;
  inputJson: WorkloadLine[];
  previousResultJson: AuditResult;
}

export interface PriceAlertSweepSummary {
  checked: number;
  changed: number;
  emailed: number;
}

export async function evaluatePriceAlerts(
  candidates: SavedAlertCandidate[],
  deps: {
    baseUrl: string;
    recalculate?: (lines: WorkloadLine[]) => AuditResult;
    notify?: typeof sendPriceAlertEmail;
    persistUpdate?: (reportId: number, nextAudit: AuditResult) => Promise<void>;
  },
): Promise<PriceAlertSweepSummary> {
  const recalculate = deps.recalculate ?? calculateAudit;
  const notify = deps.notify ?? sendPriceAlertEmail;

  let changed = 0;
  let emailed = 0;
  const updatedReportIds = new Set<number>();

  for (const item of candidates) {
    const nextAudit = recalculate(item.inputJson);
    const prevOpt = item.previousResultJson.totalFinalMonthlyUsd;
    const nextOpt = nextAudit.totalFinalMonthlyUsd;
    const delta = Math.abs(nextOpt - prevOpt);
    const pctDelta = delta / Math.max(1, prevOpt);

    if (delta < 5 && pctDelta < 0.05) {
      continue;
    }

    changed++;
    const status = await notify({
      to: item.email,
      reportUrl: `${deps.baseUrl}/r/${item.slug}`,
      previousOptimizedMonthlyUsd: prevOpt,
      newOptimizedMonthlyUsd: nextOpt,
      newAnnualSavingsUsd: nextAudit.annualSavingsUsd,
    });

    if (status === "sent") {
      emailed++;
    }

    if (deps.persistUpdate && !updatedReportIds.has(item.reportId)) {
      updatedReportIds.add(item.reportId);
      await deps.persistUpdate(item.reportId, nextAudit);
    }
  }

  return {
    checked: candidates.length,
    changed,
    emailed,
  };
}

export async function runPriceAlertsSweep(): Promise<PriceAlertSweepSummary> {
  const db = getDb();
  if (!db) {
    return { checked: 0, changed: 0, emailed: 0 };
  }

  const rows = await db
    .select({
      reportId: reports.id,
      slug: reports.slug,
      email: leads.email,
      inputJson: reports.inputJson,
      previousResultJson: reports.resultJson,
    })
    .from(leads)
    .innerJoin(reports, eq(leads.reportId, reports.id))
    .limit(50);

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://meterline-audit.vercel.app";

  return evaluatePriceAlerts(rows, {
    baseUrl,
    persistUpdate: async (reportId, nextAudit) => {
      await db
        .update(reports)
        .set({
          resultJson: nextAudit,
          totalBaselineUsd: nextAudit.totalBaselineMonthlyUsd.toFixed(2),
          totalOptimizedUsd: nextAudit.totalFinalMonthlyUsd.toFixed(2),
          efficiencyGrade: nextAudit.efficiencyGrade,
        })
        .where(eq(reports.id, reportId));
    },
  });
}

