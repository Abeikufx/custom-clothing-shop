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
        className="rounded-full border border-[#7ec4f0]/45 px-4 py-2 text-sm text-white transition hover:bg-[#1a73c7]"
      >
        {isOpen ? "Close" : "Menu"}
      </button>

      <nav
        id="storefront-mobile-menu"
        aria-label="Mobile navigation"
        onClick={closeMenu}
        className={`absolute right-0 top-full z-50 mt-3 w-64 rounded-2xl border border-[#7ec4f0]/30 bg-[#072a4a] p-3 text-[#d6ebf8] shadow-lg ${
          isOpen ? "block" : "hidden"
        }`}
      >
        <Link
          href="/collection"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#0d5ea8]"
        >
          Collection
        </Link>
        <Link
          href="/artist-merch"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#0d5ea8]"
        >
          Artist Merch
        </Link>
        <Link
          href="/footballers"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#0d5ea8]"
        >
          Footballers
        </Link>
        <Link
          href="/custom-order"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#0d5ea8]"
        >
          Custom Orders
        </Link>
        <Link
          href="/#story"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#0d5ea8]"
        >
          Our approach
        </Link>
        <div className="px-3 py-2">
          <DashboardLink />
        </div>
        <Link
          href="/bag"
          aria-label={`Shopping bag with ${bagItemCount} items`}
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#0d5ea8]"
        >
          Bag ({bagItemCount})
        </Link>
      </nav>
    </div>
  );
}
