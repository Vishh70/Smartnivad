import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(160),
  subject: z.string().trim().min(2).max(160),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(4000),
});

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const rate = checkRateLimit(`contact_${ip}`, 5, 60000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many submissions. Try again in ${rate.retryAfter}s.` },
      { status: 429 },
    );
  }

  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid contact form input",
        },
        { status: 400 },
      );
    }

    const saved = await prisma.contactMessage.create({
      data: parsed.data,
    });

    return NextResponse.json(
      {
        success: true,
        id: saved.id,
        message: "Thank you! Your message has been received.",
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[API /contact] Error:", err);
    return NextResponse.json(
      { error: "Unable to save your message right now." },
      { status: 500 },
    );
  }
}
