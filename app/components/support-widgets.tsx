"use client";

import { FormEvent, useState } from "react";
import { usePathname } from "next/navigation";
import { STORE_WHATSAPP, whatsappHref } from "@/lib/store-contact";

function isSupportOnline(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hour12: false,
      timeZone: "Africa/Accra",
    }).format(now)
  );
  const weekday = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "Africa/Accra",
  }).format(now);
  return weekday !== "Sun" && hour >= 9 && hour < 19;
}

export function SupportWidgets() {
  const pathname = usePathname();
  const hideOnMobileProduct = Boolean(
    pathname?.startsWith("/products/") ||
      pathname === "/account" ||
      pathname === "/dashboard" ||
      pathname?.startsWith("/dashboard/")
  );
  const [online, setOnline] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState("");

  function sendMessage(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim() || "Hello MARS & CO., I need help with an order.";
    window.open(whatsappHref(text), "_blank", "noopener");
    setDraft("");
  }

  return (
    <>
      <a
        href={whatsappHref("Hello MARS & CO., I would like to place an order.")}
        target="_blank"
        rel="noreferrer"
        data-support-fab
        className={`fixed bottom-1.5 left-1.5 z-40 min-h-11 items-center rounded-full bg-[#0f6b5c] px-3 py-2 text-[11px] font-medium text-white shadow-lg sm:bottom-5 sm:left-4 sm:min-h-0 sm:px-4 sm:py-3 sm:text-sm ${
          hideOnMobileProduct ? "hidden md:inline-flex" : "inline-flex"
        }`}
      >
        <span className="sm:hidden">WhatsApp</span>
        <span className="hidden sm:inline">WhatsApp order</span>
      </a>

      <div
        data-support-fab
        className={`fixed bottom-1.5 right-1.5 z-40 sm:bottom-5 sm:right-4 ${
          hideOnMobileProduct ? "hidden md:block" : ""
        }`}
      >
        {chatOpen && (
          <div className="mb-3 w-72 rounded-2xl border border-[#0d6e8a]/15 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <p className="font-medium">Studio chat</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  online ? "bg-[#e5f6f2] text-[#0f6b5c]" : "bg-[#eef6f9] text-[#4d6a78]"
                }`}
              >
                {online ? "Available" : "Away"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#4d6a78]">
              {online
                ? "The Accra studio is online. Send a note and we will continue on WhatsApp."
                : "The studio is away. Leave a message and we will reply on WhatsApp."}
            </p>
            <form onSubmit={sendMessage} className="mt-3 space-y-2">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={3}
                placeholder="How can we help?"
                className="w-full rounded-xl border border-[#0d6e8a]/20 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#0d6e8a] px-4 py-2 text-sm text-white"
              >
                Continue on WhatsApp
              </button>
            </form>
            <p className="mt-2 text-[11px] text-[#4d6a78]">WhatsApp {STORE_WHATSAPP}</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
          setOnline(isSupportOnline(new Date()));
          setChatOpen((open) => !open);
        }}
          className="inline-flex min-h-11 items-center rounded-full bg-[#062033] px-3 py-2 text-[11px] font-medium text-white shadow-lg sm:min-h-0 sm:px-4 sm:py-3 sm:text-sm"
        >
          {chatOpen ? "Close chat" : "Live chat"}
        </button>
      </div>
    </>
  );
}
