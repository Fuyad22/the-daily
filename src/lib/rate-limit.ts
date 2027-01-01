import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimit } from "@/db/schema";

const upstashLimiters = new Map<string, Ratelimit>();

function isUpstashConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

function getUpstashLimiter(limit: number, windowSeconds: number): Ratelimit {
  const cacheKey = `${limit}:${windowSeconds}`;
  let limiter = upstashLimiters.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
      prefix: "the-daily",
    });
    upstashLimiters.set(cacheKey, limiter);
  }
  return limiter;
}

/**
 * Counts one attempt and says whether it is one too many. The counts are kept in
 * Upstash Redis when that is set up, otherwise in the database.
 *
 * Keep `windowSeconds` at LONGEST_WINDOW or less. Better Auth uses the same table
 * and clears rows that are older than its own longest window.
 */
export async function isRateLimited(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  if (isUpstashConfigured()) {
    const { success } = await getUpstashLimiter(limit, windowSeconds).limit(key);
    return !success;
  }

  const now = Date.now();
  const isOver = sql`${rateLimit.lastRequest} <= ${now - windowSeconds * 1000}`;
  const [row] = await db
    .insert(rateLimit)
    .values({ id: crypto.randomUUID(), key: `app:${key}`, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${rateLimit.count} + 1 end`,
        // The start of the window, so it ends on time however often someone tries.
        lastRequest: sql`case when ${isOver} then ${now} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });
  return row.count > limit;
}

export const LONGEST_WINDOW = 600;
