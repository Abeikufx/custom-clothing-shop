"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DashboardLink from "@/app/components/dashboard-link";
import { LiveSearch } from "@/app/components/live-search";
import { ThemeToggle } from "@/app/components/theme-toggle";

export default function StorefrontMobileMenu({
  bagItemCount,
}: {
  bagItemCount: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  function closeMenu() {
    setIsOpen(false);
  }

  return (
    <div className="relative md:hidden">
      <button
        ref={menuButtonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls="storefront-mobile-menu"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        onClick={() => setIsOpen((open) => !open)}
        className="rounded-full border border-white/25 px-4 py-2 text-sm text-white transition hover:bg-white hover:text-[#062033]"
      >
        {isOpen ? "Close" : "Menu"}
      </button>

      <nav
        id="storefront-mobile-menu"
        aria-label="Mobile navigation"
        className={`absolute right-0 top-full z-50 mt-3 max-h-[min(72vh,34rem)] w-72 overflow-y-auto rounded-2xl border border-[#0d6e8a]/15 bg-[#f7fbfd] p-3 text-[#0c2430] shadow-lg ${
          isOpen ? "block" : "hidden"
        }`}
      >
        <div className="mb-2 px-1" onClick={(event) => event.stopPropagation()}>
          <LiveSearch compact />
        </div>
        <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2">
          <span className="text-xs text-[#4d6a78]">Theme</span>
          <ThemeToggle />
        </div>
        <div onClick={closeMenu}>
          <Link href="/collection" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Collection</Link>
          <Link href="/artist-merch" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Artist Merch</Link>
          <Link href="/footballers" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Footballers</Link>
          <Link href="/custom-order" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Custom Orders</Link>
          <Link href="/custom-studio" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Custom Studio</Link>
          <Link href="/bulk-orders" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Bulk orders</Link>
          <Link href="/bundles" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Bundles</Link>
          <Link href="/drops" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Drops</Link>
          <Link href="/merch-box" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Merch Box</Link>
          <Link href="/ambassadors" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Campus reps</Link>
          <Link href="/style-assistant" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Style Assistant</Link>
          <Link href="/community" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Community</Link>
          <Link href="/rewards" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Rewards</Link>
          <Link href="/gift-cards" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">Gift Cards</Link>
          <Link href="/faq" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]">FAQ</Link>
          <div className="px-3 py-2">
            <DashboardLink />
          </div>
          <Link
            href="/bag"
            aria-label={`Shopping bag with ${bagItemCount} items`}
            className="block rounded-lg px-3 py-2 text-sm hover:bg-[#d7eef4]"
          >
            Bag ({bagItemCount})
          </Link>
        </div>
      </nav>
    </div>
  );
}
