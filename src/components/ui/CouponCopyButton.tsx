"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CouponCopyButton({
  code,
  className = "",
}: {
  code: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white px-3 py-2 text-xs font-bold transition-colors ${className}`}
    >
      {copied ? (
        <>
          <Check size={14} className="text-emerald-400" /> Copied
        </>
      ) : (
        <>
          <Copy size={14} /> Copy
        </>
      )}
    </button>
  );
}
