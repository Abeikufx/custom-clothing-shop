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

  function shareX() {
    const text = "Check this out from MARS & CO.: " + window.location.href;
    window.open(
      "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text),
      "_blank",
      "noopener"
    );
  }

  async function shareInstagram() {
    await copyLink();
    window.open("https://www.instagram.com/", "_blank", "noopener");
  }

  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <button type="button" onClick={shareWhatsApp} className="rounded-full bg-[#0d6e8a] px-4 py-2 text-sm font-medium text-white">
        WhatsApp
      </button>
      <button type="button" onClick={() => void copyLink()} className="rounded-full border border-[#0d6e8a]/20 bg-white px-4 py-2 text-sm">
        {copied ? "Copied!" : "Copy link"}
      </button>
      <button type="button" onClick={shareX} className="rounded-full border border-[#0d6e8a]/20 bg-white px-4 py-2 text-sm">
        Share on X
      </button>
      <button type="button" onClick={() => void shareInstagram()} className="rounded-full border border-[#0d6e8a]/20 bg-white px-4 py-2 text-sm">
        Instagram helper
      </button>
    </div>
  );
}
