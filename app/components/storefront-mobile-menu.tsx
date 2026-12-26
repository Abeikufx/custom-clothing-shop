"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import DashboardLink from "@/app/components/dashboard-link";

export default function StorefrontMobileMenu({
  bagItemCount,
}: {
  bagItemCount: number;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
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

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    const trimmed = searchQuery.trim();
    closeMenu();
    router.push(
      trimmed ? `/collection?q=${encodeURIComponent(trimmed)}` : "/collection"
    );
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
        className={`absolute right-0 top-full z-50 mt-3 w-72 rounded-2xl border border-[#29251f]/10 bg-[#f7f3eb] p-3 text-[#29251f] shadow-lg ${
          isOpen ? "block" : "hidden"
        }`}
      >
        <form
          onSubmit={handleSearch}
          onClick={(event) => event.stopPropagation()}
          className="mb-2"
        >
          <label className="sr-only" htmlFor="mobile-menu-search">
            Search products
          </label>
          <div className="flex items-center rounded-full border border-[#29251f]/15 bg-white py-0.5 pl-3 pr-1">
            <input
              id="mobile-menu-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search pieces…"
              className="w-full min-w-0 bg-transparent py-1.5 text-sm outline-none placeholder:text-stone-400 focus-visible:outline-none"
            />
            <button
              type="submit"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-[#141712] hover:bg-[#ebe6dc]"
            >
              Go
            </button>
          </div>
        </form>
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
          href="/custom-order"
          className="block rounded-lg px-3 py-2 text-sm transition hover:bg-[#e8dfd1]"
        >
          Custom Orders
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
