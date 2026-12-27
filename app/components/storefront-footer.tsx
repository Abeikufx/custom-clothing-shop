"use client";

import Link from "next/link";
import { CurrencySwitcher } from "@/app/components/currency-switcher";
import { DataSaverToggle } from "@/app/components/data-saver-toggle";
import { EngagementBanners } from "@/app/components/engagement-banners";
import { GreetingToggle } from "@/app/components/greeting-toggle";
import { ThemeToggle } from "@/app/components/theme-toggle";

interface StorefrontFooterProps {
  brandName?: string;
  tagline?: string;
}

export function StorefrontFooter({
  brandName = "MARS & CO.",
  tagline = "Coastal tailoring, small-batch artist capsules, and bespoke commissions from Accra, delivered across Ghana.",
}: StorefrontFooterProps) {
  const year = 2026;

  return (
    <footer className="mt-16 border-t border-white/10 bg-[#062033] pb-24 text-[#eef6f9] sm:pb-8">
      <EngagementBanners />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-serif text-2xl font-semibold tracking-[0.14em] text-white">
              {brandName}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
              {tagline}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#b7e7f2]">
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                Paystack Protected
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                Tracked Dispatch
              </span>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">
              Shop
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              <li><Link href="/collection" className="hover:text-[#b7e7f2] hover:underline">All Collection</Link></li>
              <li><Link href="/artist-merch" className="hover:text-[#b7e7f2] hover:underline">Artist Merch</Link></li>
              <li><Link href="/artists" className="hover:text-[#b7e7f2] hover:underline">Artists</Link></li>
              <li><Link href="/lookbook" className="hover:text-[#b7e7f2] hover:underline">Lookbook</Link></li>
              <li><Link href="/footballers" className="hover:text-[#b7e7f2] hover:underline">Footballers</Link></li>
              <li><Link href="/custom-order" className="hover:text-[#b7e7f2] hover:underline">Custom Orders</Link></li>
              <li><Link href="/custom-studio" className="hover:text-[#b7e7f2] hover:underline">Custom Studio</Link></li>
              <li><Link href="/bulk-orders" className="hover:text-[#b7e7f2] hover:underline">Bulk orders</Link></li>
              <li><Link href="/bundles" className="hover:text-[#b7e7f2] hover:underline">Bundles</Link></li>
              <li><Link href="/drops" className="hover:text-[#b7e7f2] hover:underline">Drops</Link></li>
              <li><Link href="/merch-box" className="hover:text-[#b7e7f2] hover:underline">Merch Box</Link></li>
              <li><Link href="/gift-cards" className="hover:text-[#b7e7f2] hover:underline">Gift Cards</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">
              Client Care
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              <li><Link href="/orders/track" className="hover:text-[#b7e7f2] hover:underline">Order Tracking</Link></li>
              <li><Link href="/dashboard" className="hover:text-[#b7e7f2] hover:underline">Account</Link></li>
              <li><Link href="/faq" className="hover:text-[#b7e7f2] hover:underline">FAQ</Link></li>
              <li><Link href="/delivery-returns" className="hover:text-[#b7e7f2] hover:underline">Delivery &amp; Returns</Link></li>
              <li><Link href="/quality-promise" className="hover:text-[#b7e7f2] hover:underline">Quality Promise</Link></li>
              <li><Link href="/returns" className="hover:text-[#b7e7f2] hover:underline">Returns portal</Link></li>
              <li><Link href="/community" className="hover:text-[#b7e7f2] hover:underline">Community</Link></li>
              <li><Link href="/ambassadors" className="hover:text-[#b7e7f2] hover:underline">Campus reps</Link></li>
              <li><Link href="/creator" className="hover:text-[#b7e7f2] hover:underline">Creator portal</Link></li>
              <li><Link href="/style-assistant" className="hover:text-[#b7e7f2] hover:underline">Style Assistant</Link></li>
              <li><Link href="/rewards" className="hover:text-[#b7e7f2] hover:underline">Rewards</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row">
          <p>© {year} {brandName} All rights reserved.</p>
          <div className="flex max-w-full flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <GreetingToggle inverted />
            <ThemeToggle inverted />
            <CurrencySwitcher />
            <DataSaverToggle inverted />
            <Link href="/lookbook" className="hover:text-white">Lookbook</Link>
            <Link href="/custom-order" className="hover:text-[#b7e7f2]">Commissions</Link>
            <Link href="/payment/verify" className="hover:text-white">Verify Payment</Link>
            <button
              type="button"
              className="hover:text-white"
              onClick={() => {
                window.localStorage.removeItem("mars-consent-seen");
                window.dispatchEvent(new Event("mars-consent-seen-change"));
              }}
            >
              Privacy preferences
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
