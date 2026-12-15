import { nanoid } from "nanoid";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { reports } from "@/db/schema";
import { calculateAudit } from "@/lib/cost-engine";
import { WorkloadInputSchema } from "@/lib/intake/schema";
import {
  checkAndConsumeRateLimit,
  extractClientIp,
  hashIp,
} from "@/lib/security/rate-limit";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = WorkloadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid workload lines.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashIp(extractClientIp(req.headers));
  const rl = await checkAndConsumeRateLimit(ipHash, "calc_1m", 30, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many calculation requests. Please wait a minute." },
      { status: 429 },
    );
  }

  const audit = calculateAudit(parsed.data.lines);
  const slug = nanoid(8);

  const db = getDb();
  if (db) {
    try {
      await db.insert(reports).values({
        slug,
        inputJson: parsed.data.lines,
        resultJson: audit,
        totalBaselineUsd: audit.totalBaselineMonthlyUsd.toFixed(2),
        totalOptimizedUsd: audit.totalFinalMonthlyUsd.toFixed(2),
        efficiencyGrade: audit.efficiencyGrade,
      });
    } catch (err) {
      console.error("Failed to persist report:", err);
      // Non-fatal: still return deterministic audit so user gets instant value
      return NextResponse.json({ slug: null, audit, persisted: false });
    }
  }

  return NextResponse.json({
    slug: db ? slug : null,
    audit,
    persisted: Boolean(db),
  });
}
