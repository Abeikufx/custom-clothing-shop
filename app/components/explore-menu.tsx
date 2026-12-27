"use client";

import Link from "next/link";
import { useState } from "react";

const LINKS = [
  { href: "/custom-studio", label: "Custom Studio" },
  { href: "/bulk-orders", label: "Bulk orders" },
  { href: "/artists", label: "Artists" },
  { href: "/lookbook", label: "Lookbook" },
  { href: "/bundles", label: "Bundles" },
  { href: "/drops", label: "Drops" },
  { href: "/merch-box", label: "Merch Box" },
  { href: "/ambassadors", label: "Campus reps" },
  { href: "/style-assistant", label: "Style Assistant" },
  { href: "/community", label: "Community" },
  { href: "/rewards", label: "Rewards" },
  { href: "/gift-cards", label: "Gift Cards" },
];

export function ExploreMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative hidden lg:block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-medium text-white/85 hover:bg-white/10"
      >
        Explore
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-52 rounded-2xl bg-[#e8f4fc] p-2 text-[#06243d] shadow-lg">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm hover:bg-white"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
