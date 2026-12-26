"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShoppingBag } from "@/lib/shopping-bag";
import StorefrontMobileMenu from "@/app/components/storefront-mobile-menu";
import { CartIcon } from "@/app/components/CartIcon";
import { LiveSearch } from "@/app/components/live-search";
import { ExploreMenu } from "@/app/components/explore-menu";
import { CurrencySwitcher } from "@/app/components/currency-switcher";
import { DataSaverToggle } from "@/app/components/data-saver-toggle";
import { GreetingToggle } from "@/app/components/greeting-toggle";
import { ThemeToggle } from "@/app/components/theme-toggle";

const NAV_LINKS = [
  { label: "Collection", href: "/collection" },
  { label: "Artist Merch", href: "/artist-merch" },
  { label: "Footballers", href: "/footballers" },
  { label: "Custom", href: "/custom-order" },
] as const;

type StorefrontHeaderProps = {
  showSearch?: boolean;
  variant?: "default" | "minimal";
};

export function StorefrontHeader({
  showSearch = true,
  variant = "default",
}: StorefrontHeaderProps) {
  const pathname = usePathname();
  const { items: bagItems } = useShoppingBag();
  const bagCount = bagItems.length;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#062033]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="shrink-0 font-serif text-lg font-semibold tracking-tight text-white sm:text-xl"
        >
          MARS &amp; <span className="italic text-[#7ed0e4]">CO.</span>
        </Link>

        <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#1aa6c9] text-white"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <ExploreMenu />
        </nav>

        {showSearch && variant === "default" && <LiveSearch />}

        <div
          className={`flex items-center gap-1 sm:gap-2 ${
            showSearch && variant === "default" ? "md:ml-2" : "ml-auto"
          }`}
        >
          <span className="hidden lg:inline-flex">
            <GreetingToggle inverted />
          </span>
          <span className="hidden sm:inline-flex">
            <ThemeToggle inverted />
          </span>
          <span className="hidden sm:inline-flex">
            <DataSaverToggle inverted />
          </span>
          <span className="hidden sm:inline-flex">
            <CurrencySwitcher compact />
          </span>
          <Link
            href="/dashboard"
            className="hidden rounded-full px-3 py-1.5 text-sm font-medium text-white/90 transition hover:bg-white/10 sm:inline-flex"
          >
            Account
          </Link>
          <div className="text-white [&_button]:text-white [&_button:hover]:bg-white/10">
            <CartIcon count={bagCount} />
          </div>
          <StorefrontMobileMenu bagItemCount={bagCount} />
        </div>
      </div>
    </header>
  );
}
