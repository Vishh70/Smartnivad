"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

interface ShareDealButtonsProps {
  title: string;
  slug: string;
  priceLabel: string;
}

export function ShareDealButtons({
  title,
  slug,
  priceLabel,
}: ShareDealButtonsProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/product/${slug}`
      : `https://smartnivad.vercel.app/product/${slug}`;

  const encodedText = encodeURIComponent(
    `${title} at ${priceLabel} — ${shareUrl}`,
  );
  const encodedUrl = encodeURIComponent(shareUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`https://api.whatsapp.com/send?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-xs font-bold transition-colors"
      >
        WhatsApp
      </a>
      <a
        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(`${title} at ${priceLabel}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white py-2 px-3 text-xs font-bold transition-colors"
      >
        Telegram
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 min-w-[90px] inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white py-2 px-3 text-xs font-bold transition-colors"
      >
        Share on X
      </a>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy deal link"
        className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 py-2 px-3 text-xs font-bold transition-colors"
      >
        {copied ? (
          <>
            <Check size={14} className="text-emerald-600" /> Copied
          </>
        ) : (
          <>
            <Copy size={14} /> Copy Link
          </>
        )}
      </button>
    </div>
  );
}

export function CompactShareIcon({
  title,
  slug,
}: {
  title: string;
  slug: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/product/${slug}`
        : `https://smartnivad.vercel.app/product/${slug}`;
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label="Share deal"
      title={copied ? "Link copied!" : "Share deal"}
      className="bg-white border border-slate-200 hover:border-blue-300 text-slate-600 hover:text-blue-700 w-10 h-10 flex items-center justify-center rounded-full shadow-xs transition-colors"
    >
      {copied ? (
        <Check size={18} className="text-emerald-600" />
      ) : (
        <Share2 size={18} />
      )}
    </button>
  );
}
