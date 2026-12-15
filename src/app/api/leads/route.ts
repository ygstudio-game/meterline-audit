import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { leads, reports } from "@/db/schema";
import { sendReportEmail } from "@/lib/email/send-report";
import {
  checkAndConsumeRateLimit,
  extractClientIp,
  hashIp,
} from "@/lib/security/rate-limit";

const LeadRequestSchema = z.object({
  slug: z.string().min(4).max(32).nullable().optional(),
  email: z.string().email("Please enter a valid work email."),
  company: z.string().max(120).optional(),
  role: z.string().max(80).optional(),
  monthlySpendBand: z.string().max(40).optional(),
  leadType: z.enum(["report_save", "price_alert"]).default("report_save"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = LeadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid lead fields." },
      { status: 400 },
    );
  }

  const ipHash = hashIp(extractClientIp(req.headers));
  const rl = await checkAndConsumeRateLimit(ipHash, "lead_1h", 5, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many lead submissions. Please try again later." },
      { status: 429 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({
      saved: false,
      emailSent: false,
      message: "Database not configured in local preview mode.",
    });
  }

  let reportRow: {
    id: number;
    slug: string;
    resultJson: { annualSavingsUsd: number; efficiencyGrade: string };
  } | null = null;

  if (parsed.data.slug) {
    const found = await db
      .select({
        id: reports.id,
        slug: reports.slug,
        resultJson: reports.resultJson,
      })
      .from(reports)
      .where(eq(reports.slug, parsed.data.slug))
      .limit(1);
    reportRow = found[0] ?? null;
  }

  if (!reportRow) {
    return NextResponse.json(
      { error: "Associated audit report not found." },
      { status: 404 },
    );
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://meterline-audit.vercel.app";
  const reportUrl = `${baseUrl}/r/${reportRow.slug}`;

  const emailStatus = await sendReportEmail({
    to: parsed.data.email,
    reportUrl,
    annualSavingsUsd: reportRow.resultJson.annualSavingsUsd,
    efficiencyGrade: reportRow.resultJson.efficiencyGrade,
  });

  await db.insert(leads).values({
    reportId: reportRow.id,
    email: parsed.data.email,
    company: parsed.data.company ?? null,
    role: parsed.data.role ?? null,
    monthlySpendBand: parsed.data.monthlySpendBand ?? null,
    leadType: parsed.data.leadType,
    emailStatus,
  });

  return NextResponse.json({
    saved: true,
    emailSent: emailStatus === "sent",
    reportUrl,
  });
}

