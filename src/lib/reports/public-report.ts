import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { reports } from "@/db/schema";
import type { AuditResult, WorkloadLine } from "@/lib/cost-engine/types";

export interface PublicReport {
  slug: string;
  lines: WorkloadLine[];
  result: AuditResult;
  createdAt: string;
}

export function sanitizePublicReport(row: {
  slug: string;
  inputJson: WorkloadLine[];
  resultJson: AuditResult;
  createdAt: Date | string;
}): PublicReport {
  return {
    slug: String(row.slug),
    lines: row.inputJson,
    result: row.resultJson,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
  };
}

export async function getPublicReportBySlug(
  slug: string,
): Promise<PublicReport | null> {
  const db = getDb();
  if (!db) return null;

  const rows = await db
    .select({
      slug: reports.slug,
      inputJson: reports.inputJson,
      resultJson: reports.resultJson,
      createdAt: reports.createdAt,
    })
    .from(reports)
    .where(eq(reports.slug, slug))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  return sanitizePublicReport(row);
}

