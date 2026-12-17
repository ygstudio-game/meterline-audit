import { NextRequest, NextResponse } from "next/server";
import { runPriceAlertsSweep } from "@/lib/reports/price-alerts";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await runPriceAlertsSweep();
    return NextResponse.json({ ok: true, ...summary }, { status: 200 });
  } catch (err) {
    console.error("Price alert sweep failed:", err);
    return NextResponse.json(
      { error: "Price alert sweep failed." },
      { status: 500 },
    );
  }
}

