import { NextResponse } from "next/server";
import { processSocialQueue } from "@/lib/social/worker";
import { prisma } from "@/lib/prisma";

export const maxDuration = 30;

const LOCK_KEY = "social_worker_last_run_at";
const COOLDOWN_MS = 55_000;

export async function GET(request: Request) {
  try {
    // Enforce CRON_SECRET presence and exact Bearer token match
    const authHeader =
      request.headers.get("authorization") ||
      request.headers.get("Authorization");
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const force = searchParams.get("force") === "true";

    // Prevent overlapping/duplicate rapid runs from external schedulers
    if (!force) {
      const last = await prisma.platformSetting.findUnique({
        where: { key: LOCK_KEY },
      });
      if (last) {
        const elapsed = Date.now() - Number(last.value);
        if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < COOLDOWN_MS) {
          return NextResponse.json({
            success: true,
            skipped: true,
            reason: "Cooldown active to prevent duplicate queue execution",
          });
        }
      }
    }

    await prisma.platformSetting.upsert({
      where: { key: LOCK_KEY },
      update: { value: String(Date.now()) },
      create: { key: LOCK_KEY, value: String(Date.now()) },
    });

    const result = await processSocialQueue();
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      processed: result.processed,
      skippedReason: result.skippedReason ?? null,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Social Worker Cron Error:", error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}
