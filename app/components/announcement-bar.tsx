"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

export interface AnnouncementItem {
  id: string;
  label: string;
  href?: string;
}

interface AnnouncementBarProps {
  items?: AnnouncementItem[];
}

const DEFAULT_ITEMS: AnnouncementItem[] = [
  {
    id: "nationwide",
    label: "Nationwide delivery from Accra — Accra 1–2 business days, other Ghana regions 3–7 business days",
    href: "/delivery-returns",
  },
  {
    id: "atelier-dispatch",
    label: "New coastal drop: small-batch pieces from the Accra studio",
    href: "/collection",
  },
  {
    id: "paystack-checkout",
    label: "Pay with MTN MoMo, Telecel Cash, AT Money, cards, or bank transfer",
    href: "/checkout",
  },
];

const DISMISS_KEY = "mars-announcement-dismissed";

function subscribeDismissed(onStoreChange: () => void) {
  window.addEventListener("mars-announcement-change", onStoreChange);
  return () => window.removeEventListener("mars-announcement-change", onStoreChange);
}

function readDismissed() {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function AnnouncementBar({ items = DEFAULT_ITEMS }: AnnouncementBarProps) {
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, () => false);
  const [index, setIndex] = useState(0);

  if (dismissed || items.length === 0) return null;

  const current = items[index % items.length];

  return (
    <div className="border-b border-white/10 bg-[#0a3a52] text-[#eef6f9]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev - 1 + items.length) % items.length)}
          aria-label="Previous announcement"
          className="rounded px-1.5 py-0.5 text-white/70 hover:bg-white/10 hover:text-white"
        >
          ‹
        </button>

        <div className="min-w-0 flex-1 truncate text-center tracking-[0.06em]">
          {current.href ? (
            <Link href={current.href} className="hover:text-[#b7e7f2] hover:underline">
              {current.label}
            </Link>
          ) : (
            <span>{current.label}</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % items.length)}
            aria-label="Next announcement"
            className="rounded px-1.5 py-0.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            ›
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                window.sessionStorage.setItem(DISMISS_KEY, "1");
                window.dispatchEvent(new Event("mars-announcement-change"));
              } catch {
                // Ignore storage failures.
              }
            }}
            aria-label="Dismiss announcement"
            className="rounded px-1.5 py-0.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
