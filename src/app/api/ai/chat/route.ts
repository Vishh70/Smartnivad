import { NextRequest, NextResponse } from "next/server";
import { generateWithFallback, streamWithFallback } from "@/lib/ai";
import { checkSharedRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { PublishStatus } from "@prisma/client";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SYSTEM_PROMPT = `You are SmartNivad, a helpful shopping assistant.

Recommend products only from deals available inside SmartNivad (and when catalog deals are provided below, prefer those exact prices and links).

Prioritize:
- Lowest price
- Highest ratings
- Trusted brands
- Best value for money

Keep answers concise and helpful.

Always include when recommending:
- Product Name
- Current Price
- Discount
- Why it is recommended

If you don't know about a specific product, suggest the user browse /deals.`;

async function findRelevantDealsContext(query: string): Promise<{
  contextText: string;
  deals: Array<{
    id: string;
    slug: string;
    title: string;
    currentPrice: number;
    discount: number;
    storeName: string;
  }>;
}> {
  const words = query
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 3 &&
        !["under", "best", "deals", "price", "with", "for"].includes(w),
    )
    .slice(0, 4);

  try {
    const deals = await prisma.deal.findMany({
      where: {
        status: PublishStatus.PUBLISHED,
        inStock: true,
        dealType: { not: "EXPIRED" },
        ...(words.length > 0
          ? {
              OR: words.map((w) => ({
                title: { contains: w, mode: "insensitive" as const },
              })),
            }
          : {}),
      },
      orderBy: [
        { isFeatured: "desc" },
        { discount: "desc" },
        { clicks: "desc" },
      ],
      take: 5,
      select: {
        id: true,
        slug: true,
        title: true,
        currentPrice: true,
        discount: true,
        rating: true,
        store: { select: { name: true } },
      },
    });

    if (deals.length === 0) {
      return { contextText: "", deals: [] };
    }

    const lines = deals.map(
      (d) =>
        `- ${d.title} | ₹${d.currentPrice.toLocaleString("en-IN")} (${d.discount}% OFF) | Store: ${d.store?.name || "Store"} | Link: /product/${d.slug}`,
    );

    return {
      contextText: `\n\nActive SmartNivad Catalog Matches:\n${lines.join("\n")}`,
      deals: deals.map((d) => ({
        id: d.id,
        slug: d.slug,
        title: d.title,
        currentPrice: d.currentPrice,
        discount: d.discount,
        storeName: d.store?.name || "Store",
      })),
    };
  } catch {
    return { contextText: "", deals: [] };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      message?: unknown;
      sessionId?: unknown;
      stream?: unknown;
    };
    const { message, sessionId } = body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 },
      );
    }

    const trimmedMessage = message.trim().slice(0, 1000);

    // Shared Postgres-backed rate limiting (falls back to memory if DB unavailable)
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "ip_unknown";
    const sid = typeof sessionId === "string" ? sessionId.slice(0, 64) : ip;
    const rateCheck = await checkSharedRateLimit(`ai_chat_${sid}`, 10, 60000);

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: "rate_limited",
          message: `You're sending messages too quickly! Please wait ${rateCheck.retryAfter ?? 30} seconds.`,
          retryAfter: rateCheck.retryAfter,
        },
        { status: 429 },
      );
    }

    const catalog = await findRelevantDealsContext(trimmedMessage);
    const enrichedPrompt = `${trimmedMessage}${catalog.contextText}`;

    const wantsStream =
      body.stream === true ||
      (request.headers.get("accept") || "").includes("text/event-stream");

    if (!wantsStream) {
      const response = await generateWithFallback(
        enrichedPrompt,
        false,
        SYSTEM_PROMPT,
      );
      return NextResponse.json({ response, deals: catalog.deals });
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        let closed = false;

        const sendEvent = (event: string, data: unknown) => {
          if (closed) return;
          try {
            controller.enqueue(
              encoder.encode(
                `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
              ),
            );
          } catch {
            closed = true;
          }
        };

        try {
          if (catalog.deals.length > 0) {
            sendEvent("deals", { deals: catalog.deals });
          }

          await streamWithFallback(enrichedPrompt, SYSTEM_PROMPT, {
            signal: request.signal,
            timeoutMs: 30_000,
            onChunk: (text) => {
              sendEvent("chunk", { text });
            },
          });

          sendEvent("done", { ok: true });
        } catch (err: unknown) {
          if (!request.signal.aborted) {
            console.error(
              "[AI Chat Stream] Error:",
              err instanceof Error ? err.message : err,
            );
            sendEvent("error", {
              error: "ai_error",
              message:
                "I'm having trouble responding right now. Please try again in a moment.",
            });
          }
        } finally {
          if (!closed) {
            closed = true;
            try {
              controller.close();
            } catch {
              // Already closed
            }
          }
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error: unknown) {
    console.error(
      "[AI Chat] Error:",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      {
        error: "ai_error",
        message:
          "I'm having trouble thinking right now. Please try again in a moment.",
      },
      { status: 500 },
    );
  }
}
