import { GoogleGenerativeAI } from "@google/generative-ai";

const MODELS = [
  process.env.GEMINI_MODEL || "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
];

export async function generateWithFallback(
  prompt: string,
  isJson = false,
  systemInstruction?: string,
) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const config = isJson ? { responseMimeType: "application/json" } : undefined;

  let lastError: unknown;

  for (const modelName of MODELS) {
    try {
      console.log(`[AI] Trying model: ${modelName}`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: config,
        systemInstruction,
      });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      console.log(`[AI] Success with model: ${modelName}`);
      return text;
    } catch (error: unknown) {
      console.warn(
        `[AI] Model ${modelName} failed:`,
        error instanceof Error ? error.message : error,
      );
      lastError = error;
    }
  }

  // If we reach here, all models failed.
  // For dev resilience, return a mock response if we were asking for JSON.
  if (isJson) {
    console.warn("[AI] All models failed. Returning mock JSON fallback.");
    return JSON.stringify({
      summary:
        "AI generation is currently unavailable due to high API demand. This is a fallback summary.",
      pros: ["Fallback feature 1", "Fallback feature 2"],
      cons: ["AI currently overloaded", "Cannot fetch true details"],
      tags: ["fallback", "error", "api-limit"],
      seoTitle: "Fallback SEO Title",
      seoDesc: "Fallback SEO Description for when the AI is overloaded.",
    });
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All AI models failed");
}

export interface StreamOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  onChunk: (text: string) => void;
}

/**
 * Streams AI tokens progressively via @google/generative-ai generateContentStream
 * with model fallback, abort cancellation, and timeout protection.
 */
export async function streamWithFallback(
  prompt: string,
  systemInstruction: string | undefined,
  options: StreamOptions,
): Promise<{ model: string; fullText: string }> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const timeoutMs = options.timeoutMs ?? 30_000;
  let lastError: unknown;

  for (const modelName of MODELS) {
    if (options.signal?.aborted) {
      throw new Error("Request aborted");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onParentAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onParentAbort, { once: true });

    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction,
      });

      const streamResult = await model.generateContentStream(prompt, {
        signal: controller.signal,
      });

      let fullText = "";
      for await (const chunk of streamResult.stream) {
        if (controller.signal.aborted) {
          throw new Error("Stream aborted or timed out");
        }
        const piece = chunk.text();
        if (piece) {
          fullText += piece;
          options.onChunk(piece);
        }
      }

      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onParentAbort);
      return { model: modelName, fullText };
    } catch (error: unknown) {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onParentAbort);
      if (options.signal?.aborted) {
        throw error instanceof Error ? error : new Error("Request cancelled");
      }
      console.warn(
        `[AI Stream] Model ${modelName} failed:`,
        error instanceof Error ? error.message : error,
      );
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All AI streaming models failed");
}

export interface DealInsights {
  summary: string;
  pros: string[];
  cons: string[];
}

export async function generateDealInsights(
  productTitle: string,
  description: string,
  price: number,
): Promise<DealInsights> {
  const prompt = `
    Analyze this product deal:
    Title: ${productTitle}
    Description: ${description}
    Price: ${price}

    Return a JSON object with:
    1. summary (1-2 sentences)
    2. pros (array of 3 short strings)
    3. cons (array of 2 short strings)
  `;

  try {
    const jsonStr = await generateWithFallback(prompt, true);
    return JSON.parse(jsonStr) as DealInsights;
  } catch (error) {
    console.error("[AI] Deal insights generation failed:", error);
    return {
      summary:
        "AI generation is currently unavailable due to high API demand. This is a fallback summary.",
      pros: ["Fallback feature 1", "Fallback feature 2"],
      cons: ["AI currently overloaded", "Cannot fetch true details"],
    };
  }
}
