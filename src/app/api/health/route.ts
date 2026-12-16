import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  let dbReachable = false;

  if (db) {
    try {
      await db.execute(sql`SELECT 1`);
      dbReachable = true;
    } catch {
      dbReachable = false;
    }
  }

  return NextResponse.json({
    ok: true,
    dbConfigured: Boolean(db),
    dbReachable,
    aiEnabled:
      process.env.ENABLE_AI_INTAKE !== "false" &&
      Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
    emailConfigured: Boolean(
      (process.env.EMAIL_SENDER_ADDRESS &&
        process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_SECRET &&
        process.env.GOOGLE_REFRESH_TOKEN) ||
        (process.env.SMTP_USER && process.env.SMTP_PASS) ||
        (process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
    ),
  });
}

