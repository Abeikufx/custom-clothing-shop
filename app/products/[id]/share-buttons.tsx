"use client";

import { useState } from "react";

export function ShareButtons() {
  const [copied, setCopied] = useState(false);

  function shareWhatsApp() {
    const text = "Check this out from MARS & CO.: " + window.location.href;
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex gap-2">
      <button type="button" onClick={shareWhatsApp} className="rounded-full bg-[#343d30] px-4 py-3 text-sm font-medium text-white shadow-lg">
        Share on WhatsApp
      </button>
      <button type="button" onClick={copyLink} className="rounded-full border border-black/10 bg-white px-4 py-3 text-sm font-medium text-[#29251f] shadow-lg">
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}
