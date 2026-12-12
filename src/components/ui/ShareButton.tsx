"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";

interface ShareButtonProps {
  title: string;
  path: string;
  className?: string;
  variant?: "icon" | "full";
}

export function ShareButton({
  title,
  path,
  className = "",
  variant = "icon",
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://smartnivad.vercel.app";
    const fullUrl = path.startsWith("http") ? path : `${origin}${path}`;

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({ title, url: fullUrl });
        return;
      } catch {
        // Fallback to clipboard copy if user cancels or share fails
      }
    }

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures on insecure contexts
    }
  };

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={handleShare}
        aria-label={`Share ${title}`}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors ${className}`}
      >
        {copied ? (
          <>
            <Check size={14} className="text-emerald-600" /> Copied Link
          </>
        ) : (
          <>
            <Share2 size={14} /> Share
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={`Share ${title}`}
      title={copied ? "Link copied!" : "Share deal"}
      className={`flex items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-600 hover:text-blue-700 hover:border-blue-300 transition-colors ${className}`}
    >
      {copied ? (
        <Check size={14} className="text-emerald-600" />
      ) : (
        <Share2 size={14} />
      )}
    </button>
  );
}
