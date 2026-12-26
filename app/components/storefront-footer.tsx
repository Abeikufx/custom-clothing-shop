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
    <footer className="relative mt-16 overflow-hidden border-t border-white/10 bg-[#071624] text-[#e8f1f3]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px sea-horizon" />
      <div className="pointer-events-none absolute -left-24 top-10 h-56 w-56 rounded-full bg-[#176575]/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-48 w-48 rounded-full bg-[#2a8a9a]/15 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-serif text-2xl font-semibold tracking-[0.14em] text-white">
              {brandName}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#c5d6da]">
              {tagline}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9fe0da]">
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                Paystack Protected
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                Tracked Dispatch
              </span>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8aa3ad]">
              Shop
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d7e8ea]">
              <li><Link href="/collection" className="hover:text-[#9fe0da] hover:underline">All Collection</Link></li>
              <li><Link href="/artist-merch" className="hover:text-[#9fe0da] hover:underline">Artist Merch</Link></li>
              <li><Link href="/footballers" className="hover:text-[#9fe0da] hover:underline">Footballers</Link></li>
              <li><Link href="/custom-order" className="hover:text-[#9fe0da] hover:underline">Custom Orders</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8aa3ad]">
              Client Care
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d7e8ea]">
              <li><Link href="/dashboard" className="hover:text-[#9fe0da] hover:underline">Order Tracking</Link></li>
              <li><Link href="/account" className="hover:text-[#9fe0da] hover:underline">Account</Link></li>
              <li><Link href="/bag" className="hover:text-[#9fe0da] hover:underline">Shopping Bag</Link></li>
              <li><Link href="/checkout" className="hover:text-[#9fe0da] hover:underline">Checkout</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8aa3ad]">
              Atelier Desk
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d7e8ea]">
              <li><Link href="/admin" className="hover:text-[#9fe0da] hover:underline">Admin Console</Link></li>
              <li><Link href="/admin/orders" className="hover:text-[#9fe0da] hover:underline">Orders Queue</Link></li>
              <li><Link href="/admin/custom-orders" className="hover:text-[#9fe0da] hover:underline">Bespoke Briefs</Link></li>
              <li><Link href="/admin/products" className="hover:text-[#9fe0da] hover:underline">Catalog Manager</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#8aa3ad] sm:flex-row">
          <p>© {year} {brandName} All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/collection" className="hover:text-[#d7e8ea]">Lookbook</Link>
            <Link href="/custom-order" className="hover:text-[#9fe0da]">Commissions</Link>
            <Link href="/payment/verify" className="hover:text-[#d7e8ea]">Verify Payment</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
