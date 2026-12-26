import Link from "next/link";

interface StorefrontFooterProps {
  brandName?: string;
  tagline?: string;
}

export function StorefrontFooter({
  brandName = "MARS & CO.",
  tagline = "Contemporary tailoring, small-batch artist capsules, and bespoke commissions crafted with Accra roots and global dispatch.",
}: StorefrontFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-neutral-200 bg-[#141712] text-[#f5f1e8]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-serif text-2xl font-semibold tracking-[0.14em] text-white">
              {brandName}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-300">
              {tagline}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200/90">
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                Paystack Protected
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">
                Tracked Dispatch
              </span>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Shop
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-200">
              <li><Link href="/collection" className="hover:text-amber-200 hover:underline">All Collection</Link></li>
              <li><Link href="/artist-merch" className="hover:text-amber-200 hover:underline">Artist Merch</Link></li>
              <li><Link href="/footballers" className="hover:text-amber-200 hover:underline">Footballers</Link></li>
              <li><Link href="/custom-order" className="hover:text-amber-200 hover:underline">Custom Orders</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Client Care
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-200">
              <li><Link href="/dashboard" className="hover:text-amber-200 hover:underline">Order Tracking</Link></li>
              <li><Link href="/account" className="hover:text-amber-200 hover:underline">Account</Link></li>
              <li><Link href="/bag" className="hover:text-amber-200 hover:underline">Shopping Bag</Link></li>
              <li><Link href="/checkout" className="hover:text-amber-200 hover:underline">Checkout</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Atelier Desk
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-200">
              <li><Link href="/admin" className="hover:text-amber-200 hover:underline">Admin Console</Link></li>
              <li><Link href="/admin/orders" className="hover:text-amber-200 hover:underline">Orders Queue</Link></li>
              <li><Link href="/admin/custom-orders" className="hover:text-amber-200 hover:underline">Bespoke Briefs</Link></li>
              <li><Link href="/admin/products" className="hover:text-amber-200 hover:underline">Catalog Manager</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-neutral-400 sm:flex-row">
          <p>© {year} {brandName} All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/collection" className="hover:text-neutral-200">Lookbook</Link>
            <Link href="/custom-order" className="hover:text-amber-200">Commissions</Link>
            <Link href="/payment/verify" className="hover:text-neutral-200">Verify Payment</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}