"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingFunctionError, isMissingRelationError } from "@/lib/schema-fallback";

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
  const [managed, setManaged] = useState<AnnouncementItem[] | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const rpc = await supabase.rpc("get_storefront_announcement");
      if (!active) return;
      if (!rpc.error && Array.isArray(rpc.data) && rpc.data[0]) {
        const row = rpc.data[0] as { message?: string; href?: string; active?: boolean };
        if (row.active === false) {
          setManaged([]);
          return;
        }
        setManaged([
          {
            id: "managed",
            label: row.message || DEFAULT_ITEMS[0].label,
            href: row.href || "/delivery-returns",
          },
          ...DEFAULT_ITEMS.slice(1),
        ]);
        return;
      }
      if (rpc.error && (isMissingFunctionError(rpc.error) || isMissingRelationError(rpc.error))) {
        setManaged(null);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const visibleItems = managed ?? items;
  if (dismissed || visibleItems.length === 0) return null;

  const current = visibleItems[index % visibleItems.length];

  return (
    <div className="border-b border-white/10 bg-[#0a3a52] text-[#eef6f9]">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-2 px-3 py-1.5 text-xs sm:items-center sm:gap-3 sm:px-6 sm:py-2 lg:px-8">
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev - 1 + visibleItems.length) % visibleItems.length)}
          aria-label="Previous announcement"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-white/70 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
        >
          ‹
        </button>

        <div className="min-w-0 flex-1 whitespace-normal py-2 text-center leading-snug tracking-[0.06em] line-clamp-3 sm:line-clamp-1 sm:py-0">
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
            onClick={() => setIndex((prev) => (prev + 1) % visibleItems.length)}
            aria-label="Next announcement"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-white/70 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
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
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-white/60 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
