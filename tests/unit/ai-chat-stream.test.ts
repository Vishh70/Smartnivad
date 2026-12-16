import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockStreamWithFallback = vi.fn();
const mockGenerateWithFallback = vi.fn();
const mockDealFindMany = vi.fn();
const mockCheckSharedRateLimit = vi.fn();

vi.mock("@/lib/ai", () => ({
  streamWithFallback: (...args: unknown[]) => mockStreamWithFallback(...args),
  generateWithFallback: (...args: unknown[]) =>
    mockGenerateWithFallback(...args),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkSharedRateLimit: (...args: unknown[]) =>
    mockCheckSharedRateLimit(...args),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    deal: {
      findMany: (...args: unknown[]) => mockDealFindMany(...args),
    },
  },
}));

describe("Phase 5: AI Chat SSE Streaming & Shared Rate Limiter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckSharedRateLimit.mockResolvedValue({ allowed: true });
    mockDealFindMany.mockResolvedValue([
      {
        id: "d1",
        slug: "gaming-laptop",
        title: "Gaming Laptop Pro",
        currentPrice: 49999,
        discount: 25,
        rating: 4.5,
        store: { name: "Amazon" },
      },
    ]);
  });

  it("streams SSE deals, chunks, and done events", async () => {
    mockStreamWithFallback.mockImplementation(
      async (
        _prompt: string,
        _sys: string,
        opts: { onChunk: (t: string) => void },
      ) => {
        opts.onChunk("Great ");
        opts.onChunk("deal!");
        return { model: "gemini-3.6-flash", fullText: "Great deal!" };
      },
    );

    const { POST } = await import("@/app/api/ai/chat/route");
    const req = new NextRequest("http://localhost:3000/api/ai/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        message: "Best gaming laptop",
        sessionId: "sess_test",
        stream: true,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/event-stream");

    const text = await res.text();
    expect(text).toContain("event: deals");
    expect(text).toContain("Gaming Laptop Pro");
    expect(text).toContain("event: chunk");
    expect(text).toContain("Great ");
    expect(text).toContain("deal!");
    expect(text).toContain("event: done");
  });

  it("returns 429 when shared rate limit is exceeded", async () => {
    mockCheckSharedRateLimit.mockResolvedValue({
      allowed: false,
      retryAfter: 25,
    });

    const { POST } = await import("@/app/api/ai/chat/route");
    const req = new NextRequest("http://localhost:3000/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Hello", sessionId: "sess_limit" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(429);
    const data = (await res.json()) as { error: string; retryAfter: number };
    expect(data.error).toBe("rate_limited");
    expect(data.retryAfter).toBe(25);
  });

  it("preserves non-streaming JSON fallback when stream is false", async () => {
    mockGenerateWithFallback.mockResolvedValue("Top pick: Gaming Laptop Pro");

    const { POST } = await import("@/app/api/ai/chat/route");
    const req = new NextRequest("http://localhost:3000/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Best laptop",
        sessionId: "sess_json",
        stream: false,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { response: string };
    expect(data.response).toBe("Top pick: Gaming Laptop Pro");
  });
});
