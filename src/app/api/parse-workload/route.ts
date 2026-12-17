import { NextResponse } from "next/server";
import { parsePlainEnglishWorkload } from "@/lib/intake/parser";
import { PlainEnglishRequestSchema } from "@/lib/intake/schema";
import {
  checkAndConsumeRateLimit,
  extractClientIp,
  hashIp,
} from "@/lib/security/rate-limit";

export const maxDuration = 60;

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

  const parsedInput = PlainEnglishRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error:
          parsedInput.error.issues[0]?.message ??
          "Invalid workload description.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashIp(extractClientIp(req.headers));
  const [shortWin, dailyWin] = await Promise.all([
    checkAndConsumeRateLimit(ipHash, "parse_15m", 15, 15 * 60 * 1000),
    checkAndConsumeRateLimit(ipHash, "parse_24h", 60, 24 * 60 * 60 * 1000),
  ]);

  if (!shortWin.allowed || !dailyWin.allowed) {
    return NextResponse.json(
      {
        fallback: true,
        reason: "rate_limited",
        message:
          "Rate limit reached for AI parsing. Please use the manual workload form below.",
      },
      { status: 429 },
    );
  }

  const result = await parsePlainEnglishWorkload(parsedInput.data.text);
  return NextResponse.json(result, { status: 200 });
}
