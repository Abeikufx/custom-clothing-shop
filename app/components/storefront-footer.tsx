import Link from "next/link";

interface StorefrontFooterProps {
  brandName?: string;
  tagline?: string;
}

export function StorefrontFooter({
  brandName = "MARS & CO.",
  tagline = "Contemporary tailoring, small-batch artist capsules, and bespoke commissions crafted with Accra roots and global dispatch.",
}: StorefrontFooterProps) {
  const year = 2026;

  return (
    <footer className="relative mt-16 overflow-hidden border-t border-[#7ec4f0]/20 bg-[#041526] text-[#d6ebf8]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px sea-horizon" />
      <div className="pointer-events-none absolute -left-24 top-10 h-56 w-56 rounded-full bg-[#1a73c7]/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-48 w-48 rounded-full bg-[#0d5ea8]/25 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-serif text-2xl font-semibold tracking-[0.14em] text-white">
              {brandName}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#b9daf0]">
              {tagline}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7ec4f0]">
              <span className="rounded-full border border-[#7ec4f0]/30 bg-[#0d5ea8]/30 px-3 py-1">
                Paystack Protected
              </span>
              <span className="rounded-full border border-[#7ec4f0]/30 bg-[#0d5ea8]/30 px-3 py-1">
                Tracked Dispatch
              </span>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7ec4f0]">
              Shop
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d6ebf8]">
              <li><Link href="/collection" className="hover:text-white hover:underline">All Collection</Link></li>
              <li><Link href="/artist-merch" className="hover:text-white hover:underline">Artist Merch</Link></li>
              <li><Link href="/footballers" className="hover:text-white hover:underline">Footballers</Link></li>
              <li><Link href="/custom-order" className="hover:text-white hover:underline">Custom Orders</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7ec4f0]">
              Client Care
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d6ebf8]">
              <li><Link href="/dashboard" className="hover:text-white hover:underline">Order Tracking</Link></li>
              <li><Link href="/account" className="hover:text-white hover:underline">Account</Link></li>
              <li><Link href="/bag" className="hover:text-white hover:underline">Shopping Bag</Link></li>
              <li><Link href="/checkout" className="hover:text-white hover:underline">Checkout</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7ec4f0]">
              Atelier Desk
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d6ebf8]">
              <li><Link href="/admin" className="hover:text-white hover:underline">Admin Console</Link></li>
              <li><Link href="/admin/orders" className="hover:text-white hover:underline">Orders Queue</Link></li>
              <li><Link href="/admin/custom-orders" className="hover:text-white hover:underline">Bespoke Briefs</Link></li>
              <li><Link href="/admin/products" className="hover:text-white hover:underline">Catalog Manager</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#7ec4f0]/20 pt-6 text-xs text-[#8fb6d4] sm:flex-row">
          <p>© {year} {brandName} All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/collection" className="hover:text-white">Lookbook</Link>
            <Link href="/custom-order" className="hover:text-[#7ec4f0]">Commissions</Link>
            <Link href="/payment/verify" className="hover:text-white">Verify Payment</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
