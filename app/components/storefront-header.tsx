"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useShoppingBag } from "@/lib/shopping-bag";
import StorefrontMobileMenu from "@/app/components/storefront-mobile-menu";
import { CartIcon } from "@/app/components/CartIcon";

const NAV_LINKS = [
  { label: "Collection", href: "/collection" },
  { label: "Artist Merch", href: "/artist-merch" },
  { label: "Footballers", href: "/footballers" },
  { label: "Custom", href: "/custom-order" },
] as const;

type StorefrontHeaderProps = {
  /** Show the search field in the header. Defaults to true. */
  showSearch?: boolean;
  /** Compact variant for secondary pages. */
  variant?: "default" | "minimal";
};

export function StorefrontHeader({
  showSearch = true,
  variant = "default",
}: StorefrontHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { items: bagItems } = useShoppingBag();
  const [searchQuery, setSearchQuery] = useState("");
  const bagCount = bagItems.length;

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(
      trimmed ? `/collection?q=${encodeURIComponent(trimmed)}` : "/collection"
    );
  }

  return (
    <header className="sea-glass sticky top-0 z-40 border-b border-[#0b1f33]/10">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="shrink-0 font-serif text-lg font-semibold tracking-tight text-[#0b1f33] sm:text-xl"
        >
          MARS &amp; <span className="italic text-[#176575]">CO.</span>
        </Link>

        <nav
          aria-label="Primary"
          className="ml-4 hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#0b1f33] text-[#f4f8f9]"
                    : "text-[#122430] hover:bg-[#d7e8ea]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {showSearch && variant === "default" && (
          <form
            onSubmit={handleSearch}
            className="ml-auto hidden flex-1 max-w-sm md:flex"
          >
            <div className="flex w-full items-center rounded-full border border-[#0b1f33]/12 bg-white/80 pl-4 pr-1 py-0.5 transition focus-within:border-[#176575]">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pieces…"
                aria-label="Search products"
                className="w-full min-w-0 bg-transparent py-1.5 text-sm outline-none placeholder:text-[#7a9098]"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="flex h-8 w-9 shrink-0 items-center justify-center rounded-full text-[#0b1f33] transition hover:bg-[#d7e8ea]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="h-4 w-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
              </button>
            </div>
          </form>
        )}

        <div
          className={`flex items-center gap-1 sm:gap-2 ${
            showSearch && variant === "default" ? "md:ml-2" : "ml-auto"
          }`}
        >
          <Link
            href="/dashboard"
            className="hidden rounded-full px-3 py-1.5 text-sm font-medium text-[#122430] transition hover:bg-[#d7e8ea] sm:inline-flex"
          >
            Account
          </Link>
          <CartIcon count={bagCount} />
          <StorefrontMobileMenu bagItemCount={bagCount} />
        </div>
      </div>
    </header>
  );
}
