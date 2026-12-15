import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { llmUsageDaily } from "@/db/schema";

const DEFAULT_SOFT_CAP_USD = 4.5;
const MAX_DAILY_REQUESTS = 2000;

// Conservative rates for gpt-4.1-nano / small intake parser ($0.10/1M in, $0.40/1M out)
const INTAKE_INPUT_USD_PER_M = 0.1;
const INTAKE_OUTPUT_USD_PER_M = 0.4;

export function getSoftSpendCapUsd(): number {
  const parsed = Number(process.env.DAILY_LLM_SPEND_CAP_USD);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 4.9) {
    return parsed;
  }
  return DEFAULT_SOFT_CAP_USD;
}

export function isSpendCapExceeded(
  spentUsd: number,
  capUsd = getSoftSpendCapUsd(),
): boolean {
  return spentUsd >= capUsd;
}

export function estimateIntakeCostUsd(
  inputTokens: number,
  outputTokens: number,
): number {
  return (
    (Math.max(0, inputTokens) * INTAKE_INPUT_USD_PER_M +
      Math.max(0, outputTokens) * INTAKE_OUTPUT_USD_PER_M) /
    1_000_000
  );
}

export function estimateWorstCaseIntakeUsd(
  inputChars: number,
  maxOutputTokens = 450,
): number {
  const estInputTokens = Math.ceil(Math.max(1, inputChars) / 3) + 400; // prompt + system overhead
  return estimateIntakeCostUsd(estInputTokens, maxOutputTokens);
}

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function checkSpendCap(): Promise<{
  allowed: boolean;
  spentUsd: number;
  requests: number;
}> {
  const db = getDb();
  if (!db) {
    return { allowed: true, spentUsd: 0, requests: 0 };
  }

  const today = getTodayUtc();
  const rows = await db
    .select()
    .from(llmUsageDaily)
    .where(eq(llmUsageDaily.dateUtc, today))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return { allowed: true, spentUsd: 0, requests: 0 };
  }

  const spentUsd = Number(row.estimatedSpendUsd);
  const allowed =
    !isSpendCapExceeded(spentUsd) && row.totalRequests < MAX_DAILY_REQUESTS;
  return { allowed, spentUsd, requests: row.totalRequests };
}

export async function recordLlmSpend(
  inputTokens: number,
  outputTokens: number,
  usdCost: number,
): Promise<void> {
  const db = getDb();
  if (!db) return;

  const today = getTodayUtc();
  const safeUsd = Math.max(0, usdCost).toFixed(6);

  await db
    .insert(llmUsageDaily)
    .values({
      dateUtc: today,
      totalRequests: 1,
      totalInputTokens: Math.max(0, Math.round(inputTokens)),
      totalOutputTokens: Math.max(0, Math.round(outputTokens)),
      estimatedSpendUsd: safeUsd,
    })
    .onConflictDoUpdate({
      target: llmUsageDaily.dateUtc,
      set: {
        totalRequests: sql`${llmUsageDaily.totalRequests} + 1`,
        totalInputTokens: sql`${llmUsageDaily.totalInputTokens} + ${Math.max(0, Math.round(inputTokens))}`,
        totalOutputTokens: sql`${llmUsageDaily.totalOutputTokens} + ${Math.max(0, Math.round(outputTokens))}`,
        estimatedSpendUsd: sql`${llmUsageDaily.estimatedSpendUsd} + ${safeUsd}::numeric`,
      },
    });
}
