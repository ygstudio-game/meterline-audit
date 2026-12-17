import { NextResponse } from "next/server";
import {
  checkAndConsumeRateLimit,
  extractClientIp,
  hashIp,
} from "@/lib/security/rate-limit";
import {
  runLiveSpotCheck,
  SpotCheckRequestSchema,
} from "@/lib/spot-check/runner";

export const maxDuration = 60;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = SpotCheckRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid spot-check input.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashIp(extractClientIp(req.headers));
  const [minWin, dayWin] = await Promise.all([
    checkAndConsumeRateLimit(ipHash, "spot_1m", 2, 60 * 1000),
    checkAndConsumeRateLimit(ipHash, "spot_24h", 5, 24 * 60 * 60 * 1000),
  ]);

  if (!minWin.allowed || !dayWin.allowed) {
    return NextResponse.json(
      {
        ok: false,
        reason: "rate_limited",
        message:
          "Spot-check limit reached (max 5/day per IP). Deterministic audit math remains unlimited.",
      },
      { status: 429 },
    );
  }

  const result = await runLiveSpotCheck(parsed.data);
  return NextResponse.json(result, { status: 200 });
}

