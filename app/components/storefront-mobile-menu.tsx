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
        className="rounded-full border border-[#0b1f33]/20 px-4 py-2 text-sm transition hover:bg-[#0b1f33] hover:text-white"
      >
        {isOpen ? "Close" : "Menu"}
      </button>

      <nav
        id="storefront-mobile-menu"
        aria-label="Mobile navigation"
        onClick={closeMenu}
        className={`absolute right-0 top-full z-50 mt-3 w-64 rounded-2xl border border-[#0b1f33]/10 bg-[#f4f8f9]/95 p-3 text-[#122430] shadow-lg backdrop-blur-md ${
          isOpen ? "block" : "hidden"
        }`}
      >
        <Link
          href="/collection"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#d7e8ea]"
        >
          Collection
        </Link>
        <Link
          href="/artist-merch"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#d7e8ea]"
        >
          Artist Merch
        </Link>
        <Link
          href="/footballers"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#d7e8ea]"
        >
          Footballers
        </Link>
        <Link
          href="/custom-order"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#d7e8ea]"
        >
          Custom Orders
        </Link>
        <Link
          href="/#story"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#d7e8ea]"
        >
          Our approach
        </Link>
        <div className="px-3 py-2">
          <DashboardLink />
        </div>
        <Link
          href="/bag"
          aria-label={`Shopping bag with ${bagItemCount} items`}
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#d7e8ea]"
        >
          Bag ({bagItemCount})
        </Link>
      </nav>
    </div>
  );
}
