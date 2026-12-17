import { createHash, randomBytes } from "crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

const memoryBuckets = new Map<string, { count: number; resetAtMs: number }>();

const EPHEMERAL_FALLBACK_SALT = randomBytes(16).toString("hex");

export function hashIp(ip: string): string {
  const salt =
    process.env.IP_HASH_SALT ??
    process.env.CRON_SECRET ??
    EPHEMERAL_FALLBACK_SALT;
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export function extractClientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) {
    return fwd.split(",")[0].trim();
  }
  return headers.get("x-real-ip") ?? "127.0.0.1";
}

export async function checkAndConsumeRateLimit(
  ipHash: string,
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const key = `${bucket}:${ipHash}`;
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowMs);

  const db = getDb();
  if (!db) {
    // In-memory fallback for local/CI without DB
    const existing = memoryBuckets.get(key);
    if (!existing || existing.resetAtMs <= now.getTime()) {
      memoryBuckets.set(key, { count: 1, resetAtMs: nextReset.getTime() });
      return { allowed: true, remaining: Math.max(0, limit - 1) };
    }
    const nextCount = existing.count + 1;
    existing.count = nextCount;
    return {
      allowed: nextCount <= limit,
      remaining: Math.max(0, limit - nextCount),
    };
  }

  const rows = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt: nextReset })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN ${nextReset} ELSE ${rateLimits.resetAt} END`,
      },
    })
    .returning({ count: rateLimits.count });

  const count = rows[0]?.count ?? 1;
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
  };
}
