"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DashboardLink from "@/app/components/dashboard-link";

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
        className="rounded-full border border-[#29251f]/25 px-4 py-2 text-sm transition hover:bg-[#29251f] hover:text-white"
      >
        {isOpen ? "Close" : "Menu"}
      </button>

      <nav
        id="storefront-mobile-menu"
        aria-label="Mobile navigation"
        onClick={closeMenu}
        className={`absolute right-0 top-full z-50 mt-3 w-64 rounded-2xl border border-[#29251f]/10 bg-[#f7f3eb] p-3 text-[#29251f] shadow-lg ${
          isOpen ? "block" : "hidden"
        }`}
      >
        <Link
          href="/collection"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#e8dfd1]"
        >
          Collection
        </Link>
        <Link
          href="/artist-merch"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#e8dfd1]"
        >
          Artist Merch
        </Link>
        <Link
          href="/footballers"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#e8dfd1]"
        >
          Footballers
        </Link>
        <Link
          href="/#made-for-you"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#e8dfd1]"
        >
          Made for you
        </Link>
        <Link
          href="/#story"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#e8dfd1]"
        >
          Our approach
        </Link>
        <div className="px-3 py-2">
          <DashboardLink />
        </div>
        <Link
          href="/bag"
          aria-label={`Shopping bag with ${bagItemCount} items`}
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#e8dfd1]"
        >
          Bag ({bagItemCount})
        </Link>
      </nav>
    </div>
  );
}
