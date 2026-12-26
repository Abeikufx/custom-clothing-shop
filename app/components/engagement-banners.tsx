"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useShoppingBag } from "@/lib/shopping-bag";
import {
  EMPTY_CONSENT,
  parseConsent,
  readConsentRaw,
  subscribeConsent,
} from "@/lib/consent";

export function EngagementBanners() {
  const { items } = useShoppingBag();
  const raw = useSyncExternalStore(subscribeConsent, readConsentRaw, () => "");
  const consent = useMemo(() => (raw ? parseConsent(raw) : EMPTY_CONSENT), [raw]);
  const [hideNews, setHideNews] = useState(false);
  const [hideCart, setHideCart] = useState(false);

  return (
    <>
      {!hideNews && (
        <div className="border-b border-[#0d5ea8]/15 bg-[#e8f4fc] px-4 py-2 text-center text-xs text-[#06243d]">
          Get drop notes and studio openings.{" "}
          <Link href="/#newsletter" className="underline">Join the list</Link>
          <button type="button" onClick={() => setHideNews(true)} className="ml-3 underline">Dismiss</button>
        </div>
      )}
      {!hideCart && consent.abandonedCart && items.length > 0 && (
        <div className="bg-[#0d5ea8] px-4 py-2 text-center text-xs text-white">
          Your bag is still waiting. <Link href="/checkout" className="underline">Return to checkout</Link>
          <button type="button" onClick={() => setHideCart(true)} className="ml-3 underline">Dismiss</button>
        </div>
      )}
    </>
  );
}
