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
    id: "atelier-dispatch",
    label: "Small-batch drops from Accra — worldwide tracked dispatch",
    href: "/collection",
  },
  {
    id: "bespoke-slots",
    label: "Bespoke & artist capsule briefs open for Q1 bookings",
    href: "/custom-order",
  },
  {
    id: "paystack-checkout",
    label: "Protected checkout via Paystack with live order tracking",
    href: "/dashboard",
  },
];

const DISMISS_KEY = "mars-announcement-dismissed";
const DISMISS_EVENT = "mars-announcement-dismiss";

function subscribeDismiss(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(DISMISS_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(DISMISS_EVENT, onStoreChange);
  };
}

function getDismissed() {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function AnnouncementBar({ items = DEFAULT_ITEMS }: AnnouncementBarProps) {
  const dismissed = useSyncExternalStore(subscribeDismiss, getDismissed, () => false);
  const [index, setIndex] = useState(0);

  function dismiss() {
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
      window.dispatchEvent(new Event(DISMISS_EVENT));
    } catch {
      window.dispatchEvent(new Event(DISMISS_EVENT));
    }
  }

  if (dismissed || items.length === 0) return null;

  const current = items[index % items.length];

  return (
    <div className="border-b border-white/10 bg-[#141712] text-[#f5f1e8]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev - 1 + items.length) % items.length)}
          aria-label="Previous announcement"
          className="rounded px-1.5 py-0.5 text-neutral-300 transition hover:bg-white/10 hover:text-white"
        >
          ‹
        </button>

        <div className="min-w-0 flex-1 truncate text-center tracking-[0.06em]">
          {current.href ? (
            <Link href={current.href} className="hover:text-amber-200 hover:underline">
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
            className="rounded px-1.5 py-0.5 text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            ›
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss announcement"
            className="rounded px-1.5 py-0.5 text-neutral-400 transition hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
