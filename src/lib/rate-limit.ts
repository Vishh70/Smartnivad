import crypto from "crypto";
import { prisma } from "@/lib/prisma";

// In-memory fallback map for environments without DB connectivity (e.g., unit tests)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
let lastCleanup = Date.now();

export interface RateLimitResult {
  allowed: boolean;
  retryAfter?: number;
}

export function checkRateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000,
): RateLimitResult {
  const now = Date.now();

  if (now - lastCleanup > windowMs * 2) {
    lastCleanup = now;
    for (const [key, val] of rateLimitMap.entries()) {
      if (now > val.resetAt) rateLimitMap.delete(key);
    }
  }

  const entry = rateLimitMap.get(identifier);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(identifier, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfter };
  }

  entry.count++;
  return { allowed: true };
}

function getBucketKey(identifier: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(identifier)
    .digest("hex")
    .slice(0, 32);
  return `rl:${hash}`;
}

/**
 * Postgres-backed shared rate limiter using PlatformSetting so limits hold across
 * serverless instances without requiring paid Redis. Falls back to memory if DB is unavailable.
 */
export async function checkSharedRateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000,
): Promise<RateLimitResult> {
  if (!process.env.DATABASE_URL) {
    return checkRateLimit(identifier, limit, windowMs);
  }

  const key = getBucketKey(identifier);
  const now = Date.now();

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.platformSetting.findUnique({ where: { key } });
      let count = 1;
      let resetAt = now + windowMs;

      if (existing) {
        try {
          const parsed = JSON.parse(existing.value) as {
            count?: number;
            resetAt?: number;
          };
          if (
            typeof parsed.resetAt === "number" &&
            parsed.resetAt > now &&
            typeof parsed.count === "number"
          ) {
            if (parsed.count >= limit) {
              return {
                allowed: false,
                retryAfter: Math.max(
                  1,
                  Math.ceil((parsed.resetAt - now) / 1000),
                ),
              };
            }
            count = parsed.count + 1;
            resetAt = parsed.resetAt;
          }
        } catch {
          // Malformed bucket value -> reset window
        }
      }

      await tx.platformSetting.upsert({
        where: { key },
        update: { value: JSON.stringify({ count, resetAt }) },
        create: { key, value: JSON.stringify({ count, resetAt }) },
      });

      return { allowed: true };
    });

    return result;
  } catch {
    // Graceful fallback if DB is temporarily unreachable
    return checkRateLimit(identifier, limit, windowMs);
  }
}
