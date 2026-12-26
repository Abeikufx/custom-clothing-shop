"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";
import { supabase } from "@/lib/supabase";
import { ProductImage } from "@/app/components/product-image";
import { StorefrontFooter } from "./components/storefront-footer";
import { NewsletterSignupSection } from "./components/newsletter-signup-section";

type FeaturedProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
};

const QUICK_CATEGORIES = [
  { label: "All", href: "/collection" },
  { label: "Artist Merch", href: "/artist-merch" },
  { label: "Footballers", href: "/footballers" },
  { label: "Custom Orders", href: "/custom-order" },
];

export default function Home() {
  const router = useRouter();
  const pathname = usePathname();
  const { items: bagItems } = useShoppingBag();

  const [products, setProducts] = useState<FeaturedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [addedId, setAddedId] = useState<string | null>(null);

  const bagCount = bagItems.length;

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      const { data } = await supabase
        .from("products")
        .select("id, name, category, price, image_url")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(12);

      if (active) {
        setProducts((data ?? []) as FeaturedProduct[]);
        setLoading(false);
      }
    }
    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(
      trimmed ? `/collection?q=${encodeURIComponent(trimmed)}` : "/collection"
    );
  }

  function handleQuickAdd(product: FeaturedProduct) {
    const newItem: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category || "MARS & CO.",
      price: `GHS ${Number(product.price).toFixed(2)}`,
      size: "M",
      image: product.image_url ?? undefined,
    };

    saveShoppingBag([...bagItems, newItem]);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  }

  return (
    <>
      <main className="min-h-screen bg-[#f5f3ef] pb-24 text-[#1f1f1f] md:pb-12">
        {/* Sticky Top Search Header (Temu-style pill) */}
        <header className="sticky top-0 z-40 border-b border-black/10 bg-white px-3 py-2.5 shadow-xs sm:px-6">
          <div className="mx-auto flex max-w-6xl items-center gap-2.5">
            <Link
              href="/"
              className="hidden shrink-0 font-serif text-xl font-semibold tracking-tight sm:block"
            >
              MARS &amp; <span className="italic">CO.</span>
            </Link>

            <form onSubmit={handleSearch} className="flex flex-1 items-center">
              <div className="flex w-full items-center rounded-full border-2 border-[#1f1f1f] bg-white pl-4 pr-1 py-0.5">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hoodies, artist merch, sets..."
                  aria-label="Search products"
                  className="w-full min-w-0 bg-transparent py-1.5 text-sm outline-none placeholder:text-stone-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="px-2 text-xs text-stone-400 hover:text-black"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="flex h-8 w-11 shrink-0 items-center justify-center rounded-full bg-[#1f1f1f] text-white transition hover:bg-[#343d30]"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2.2}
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

            {/* Desktop Right Links */}
            <div className="hidden items-center gap-4 text-sm font-medium md:flex">
              <Link href="/dashboard" className="hover:text-[#b46e4d]">
                You
              </Link>
              <Link
                href="/bag"
                className="relative inline-flex items-center gap-1.5 rounded-full bg-[#343d30] px-4 py-2 text-xs text-white"
              >
                Cart
                {bagCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e67e22] px-1 text-[10px] font-bold">
                    {bagCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Quick Category Pills */}
          <div className="mx-auto mt-2 flex max-w-6xl items-center gap-2 overflow-x-auto pb-0.5">
            {QUICK_CATEGORIES.map((cat) => (
              <Link
                key={cat.href}
                href={cat.href}
                className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  pathname === cat.href
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#f2eee6] text-[#29251f] hover:bg-[#e5dfd2]"
                }`}
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </header>

        {/* Green Trust Strip */}
        <div className="border-b border-black/5 bg-[#eef7ee] px-3 py-2 text-[#1b6b29]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 text-[11px] font-semibold sm:text-xs">
            <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
              <span>✓ Made in Ghana</span>
              <span className="text-black/20">|</span>
              <span>✓ Nationwide delivery</span>
              <span className="hidden text-black/20 sm:inline">|</span>
              <span className="hidden sm:inline">✓ Paystack protected</span>
            </div>
            <Link
              href="/delivery-returns"
              aria-label="Delivery and returns"
              className="shrink-0 text-sm"
            >
              ›
            </Link>
          </div>
        </div>

        {/* Dense 2-Column Marketplace Feed */}
        <section className="mx-auto max-w-6xl px-2 py-3 sm:px-6 sm:py-5">
          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="animate-pulse overflow-hidden rounded-xl bg-white p-2"
                >
                  <div className="aspect-[4/5] w-full rounded-lg bg-stone-200" />
                  <div className="mt-2 h-3 w-3/4 rounded bg-stone-200" />
                  <div className="mt-2 h-4 w-1/2 rounded bg-stone-200" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-stone-600">
              No products available yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {products.map((product, idx) => {
                const isAdded = addedId === product.id;
                const priceNum = Number(product.price);
                return (
                  <article
                    key={product.id}
                    className="flex flex-col overflow-hidden rounded-xl bg-white shadow-xs transition hover:shadow-md"
                  >
                    <Link
                      href={`/products/${product.id}`}
                      className="relative block aspect-[4/5] w-full overflow-hidden bg-[#ebe6dc]"
                    >
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        fallbackSrc="/IMG_9221.PNG"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">
                        {product.category || "DROP"}
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-2.5">
                      <Link
                        href={`/products/${product.id}`}
                        className="line-clamp-1 text-xs font-medium text-[#29251f] hover:underline sm:text-sm"
                      >
                        {product.name}
                      </Link>

                      <div className="mt-1.5 flex items-center justify-between gap-1.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#e65100] sm:text-base">
                            GH₵{priceNum.toFixed(2)}
                          </p>
                          <p className="text-[10px] font-medium text-[#806d53]">
                            {idx < 2 ? "Best seller" : "New arrival"}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          aria-label={`Quick add ${product.name} (Size M) to bag`}
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                            isAdded
                              ? "border-[#1b6b29] bg-[#1b6b29] text-white"
                              : "border-[#1f1f1f] bg-white text-[#1f1f1f] hover:bg-[#1f1f1f] hover:text-white"
                          }`}
                        >
                          {isAdded ? (
                            <span className="text-xs font-bold">✓</span>
                          ) : (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={1.8}
                              stroke="currentColor"
                              className="h-4 w-4"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                              />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Custom Order Strip */}
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-[#343d30] p-4 text-white sm:p-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#d4c4a8]">
                Custom Studio
              </p>
              <p className="mt-1 font-serif text-lg sm:text-2xl">
                Upload your artwork &amp; preview your fit.
              </p>
            </div>
            <Link
              href="/custom-order"
              className="shrink-0 rounded-full bg-[#f7f3eb] px-4 py-2 text-xs font-semibold text-[#29251f] sm:px-6 sm:py-3 sm:text-sm"
            >
              Start
            </Link>
          </div>
        </section>

        <div className="hidden md:block">
          <NewsletterSignupSection />
          <StorefrontFooter />
        </div>
      </main>

      {/* Mobile Sticky Bottom App Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-black/10 bg-white/95 backdrop-blur-sm md:hidden"
      >
        <div className="grid grid-cols-4 py-1.5 text-center text-[11px] font-medium">
          <Link
            href="/"
            className="flex flex-col items-center gap-0.5 text-[#c0392b]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
              <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
            </svg>
            <span>Home</span>
          </Link>

          <Link
            href="/collection"
            className="flex flex-col items-center gap-0.5 text-[#29251f]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12"
              />
            </svg>
            <span>Categories</span>
          </Link>

          <Link
            href="/dashboard"
            className="flex flex-col items-center gap-0.5 text-[#29251f]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
              />
            </svg>
            <span>You</span>
          </Link>

          <Link
            href="/bag"
            className="relative flex flex-col items-center gap-0.5 text-[#29251f]"
          >
            <span className="relative">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.8}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                />
              </svg>
              {bagCount > 0 && (
                <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e67e22] px-1 text-[10px] font-bold text-white">
                  {bagCount}
                </span>
              )}
            </span>
            <span>Cart</span>
          </Link>
        </div>
      </nav>
    </>
  );
}