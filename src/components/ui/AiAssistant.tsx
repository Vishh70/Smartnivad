"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  X,
  Send,
  MessageCircle,
  Sparkles,
  Square,
  RotateCcw,
} from "lucide-react";

interface RecommendedDeal {
  id: string;
  slug: string;
  title: string;
  currentPrice: number;
  discount: number;
  storeName: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  deals?: RecommendedDeal[];
  isError?: boolean;
  retryPrompt?: string;
}

const QUICK_PROMPTS = [
  "Best Laptop Under ₹50,000",
  "Best Earbuds Under ₹2,000",
  "Today's Biggest Discount",
  "Gaming Deals",
];

export function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    const hex = Array.from(array, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    return `sess_${hex}`;
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: Event) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      inputRef.current?.focus();
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Abort active stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const prompt = text.trim();
      if (!prompt || loading) return;

      const userMsg: Message = { role: "user", content: prompt };
      setMessages((prev) => [
        ...prev,
        userMsg,
        { role: "assistant", content: "" },
      ]);
      setInput("");
      setLoading(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const timeoutId = setTimeout(() => controller.abort(), 35_000);

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify({ message: prompt, sessionId, stream: true }),
          signal: controller.signal,
        });

        const contentType = res.headers.get("content-type") || "";

        if (
          !res.ok ||
          !contentType.includes("text/event-stream") ||
          !res.body
        ) {
          const data = (await res.json().catch(() => ({}))) as {
            message?: string;
            response?: string;
            deals?: RecommendedDeal[];
            error?: string;
          };

          const msgContent =
            res.status === 429
              ? `⏳ ${data.message || "Rate limit exceeded."}`
              : data.error
                ? `❌ ${data.message || "Failed to generate response."}`
                : data.response || "No response available.";

          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = {
              role: "assistant",
              content: msgContent,
              deals: data.deals,
              isError: Boolean(data.error || !res.ok),
              retryPrompt: Boolean(data.error || !res.ok) ? prompt : undefined,
            };
            return next;
          });
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let currentEvent = "message";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trimEnd();
            if (!line) {
              currentEvent = "message";
              continue;
            }
            if (line.startsWith("event:")) {
              currentEvent = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              const jsonStr = line.slice(5).trim();
              try {
                const payload = JSON.parse(jsonStr) as {
                  text?: string;
                  deals?: RecommendedDeal[];
                  message?: string;
                };
                if (currentEvent === "deals" && Array.isArray(payload.deals)) {
                  setMessages((prev) => {
                    const next = [...prev];
                    const last = next[next.length - 1];
                    if (last?.role === "assistant") {
                      next[next.length - 1] = { ...last, deals: payload.deals };
                    }
                    return next;
                  });
                } else if (currentEvent === "chunk" && payload.text) {
                  setMessages((prev) => {
                    const next = [...prev];
                    const last = next[next.length - 1];
                    if (last?.role === "assistant") {
                      next[next.length - 1] = {
                        ...last,
                        content: last.content + payload.text,
                      };
                    }
                    return next;
                  });
                } else if (currentEvent === "error") {
                  setMessages((prev) => {
                    const next = [...prev];
                    next[next.length - 1] = {
                      role: "assistant",
                      content: `❌ ${payload.message || "AI stream interrupted."}`,
                      isError: true,
                      retryPrompt: prompt,
                    };
                    return next;
                  });
                }
              } catch {
                // Ignore malformed SSE event payload
              }
            }
          }
        }
      } catch (err) {
        const aborted = err instanceof Error && err.name === "AbortError";
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (aborted && last?.role === "assistant" && last.content.trim()) {
            return next; // Keep partial streamed content when cancelled
          }
          next[next.length - 1] = {
            role: "assistant",
            content: aborted
              ? "⏹ Response cancelled or timed out."
              : "❌ Something went wrong. Please try again.",
            isError: true,
            retryPrompt: prompt,
          };
          return next;
        });
      } finally {
        clearTimeout(timeoutId);
        abortControllerRef.current = null;
        setLoading(false);
      }
    },
    [loading, sessionId],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-[90px] right-[16px] lg:bottom-[24px] lg:right-[24px] z-[40] w-[60px] h-[60px] rounded-full gradient-btn shadow-[0_15px_40px_rgba(59,130,246,.35)] flex items-center justify-center hover:scale-[1.02] transition-all duration-300 group"
          aria-label="Open AI Assistant"
        >
          <Sparkles
            size={24}
            className="text-white group-hover:rotate-12 transition-transform"
          />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse" />
        </button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div
          ref={panelRef}
          className="fixed bottom-[90px] right-[16px] lg:bottom-[24px] lg:right-[24px] z-[90] w-[380px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100dvh-8rem)] flex flex-col bg-white/95 backdrop-blur-3xl border border-gray-200 rounded-3xl shadow-[0_15px_40px_rgba(59,130,246,.35)] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-purple-50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-sm">
                <Sparkles size={18} className="text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">SmartNivad</h3>
                <p className="text-[10px] text-gray-500 font-medium">
                  Your shopping assistant {loading ? "· Streaming..." : ""}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close AI Assistant"
              className="p-2 rounded-xl hover:bg-black/5 text-gray-400 hover:text-gray-700 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center pt-8">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mx-auto mb-4">
                  <MessageCircle size={28} className="text-blue-600" />
                </div>
                <p className="text-sm font-bold text-gray-900 mb-1">
                  How can I help?
                </p>
                <p className="text-xs text-gray-500 mb-6">
                  Ask me about deals, products, or recommendations
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => void sendMessage(prompt)}
                      className="text-left px-4 py-3 rounded-xl bg-gray-50 hover:bg-blue-50 border border-gray-100 hover:border-blue-200 text-sm text-gray-700 hover:text-blue-700 font-medium transition-all"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-br-md shadow-md"
                      : "bg-gray-50 text-gray-800 border border-gray-100 rounded-bl-md"
                  }`}
                >
                  {msg.content ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="flex gap-1.5 py-1">
                      <span className="w-2 h-2 rounded-full bg-gray-400 typing-dot" />
                      <span className="w-2 h-2 rounded-full bg-gray-400 typing-dot" />
                      <span className="w-2 h-2 rounded-full bg-gray-400 typing-dot" />
                    </div>
                  )}

                  {msg.deals && msg.deals.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-gray-200 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                        Matching Live Deals
                      </p>
                      {msg.deals.slice(0, 3).map((d) => (
                        <Link
                          key={d.id}
                          href={`/product/${d.slug}`}
                          onClick={() => setIsOpen(false)}
                          className="block rounded-lg bg-white border border-gray-200 px-2.5 py-1.5 text-xs hover:border-blue-400 transition-colors"
                        >
                          <div className="font-semibold text-gray-900 line-clamp-1">
                            {d.title}
                          </div>
                          <div className="text-[11px] text-blue-700 font-bold">
                            ₹{d.currentPrice.toLocaleString("en-IN")} ·{" "}
                            {d.discount}% OFF · {d.storeName}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {msg.isError && msg.retryPrompt && !loading && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(msg.retryPrompt!)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      <RotateCcw size={12} /> Retry
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-gray-100 bg-gray-50/50"
          >
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about deals..."
                className="flex-1 px-4 py-3 bg-white rounded-xl border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all"
                disabled={loading}
              />
              {loading ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  aria-label="Stop response"
                  className="p-3 rounded-xl bg-red-600 hover:bg-red-700 text-white transition-all shadow-md"
                >
                  <Square size={18} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  className="p-3 rounded-xl gradient-btn text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md"
                >
                  <Send size={18} />
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </>
  );
}
