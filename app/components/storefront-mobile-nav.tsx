"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShoppingBag } from "@/lib/shopping-bag";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/collection", label: "Shop" },
  { href: "/dashboard", label: "Account" },
  { href: "/bag", label: "Bag" },
] as const;

export function StorefrontMobileNav() {
  const pathname = usePathname();
  const { items } = useShoppingBag();

  return (
    <nav
      aria-label="Mobile storefront"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-[#f7f3eb]/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-4 px-2 py-1.5 text-center text-[11px] font-medium">
        {LINKS.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-xl px-2 py-2 ${
                active ? "bg-[#141712] text-[#f7f3eb]" : "text-[#29251f] hover:bg-[#ebe6dc]"
              }`}
            >
              {link.label}
              {link.href === "/bag" && items.length > 0 ? ` (${items.length})` : ""}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
