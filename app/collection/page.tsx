"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLink from "@/app/components/dashboard-link";
import StorefrontMobileMenu from "@/app/components/storefront-mobile-menu";
import { CartIcon } from "@/app/components/CartIcon";
import { BrandLogo } from "@/app/components/brand-logo";
import { ProductImage } from "@/app/components/product-image";
import {
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
};

const CATEGORIES = [
  "All",
  "Ready to Wear",
  "Artist Merch",
  "Footballers",
  "Custom Orders",
];

function CollectionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { items: bagItems } = useShoppingBag();

  const initialQuery = searchParams.get("q") ?? "";
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchDraft, setSearchDraft] = useState<{ urlQuery: string; value: string }>({
    urlQuery: initialQuery,
    value: initialQuery,
  });
  const searchInput =
    searchDraft.urlQuery === initialQuery ? searchDraft.value : initialQuery;
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [addedId, setAddedId] = useState<string | null>(null);
  const [sizes, setSizes] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      const { data } = await supabase
        .from("products")
        .select("id, name, category, price, image_url")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (active) {
        setProducts((data ?? []) as Product[]);
        setLoading(false);
      }
    }
    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const searchTerm = (searchParams.get("q") ?? "").trim();

  const filteredProducts = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" ||
        (product.category ?? "").toLowerCase() ===
          selectedCategory.toLowerCase();

      const matchesQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.category ?? "").toLowerCase().includes(q);

      return matchesCategory && matchesQuery;
    });
  }, [products, selectedCategory, searchTerm]);

  const [sort, setSort] = useState("newest");
  const [maxPrice, setMaxPrice] = useState("");
  const [visible, setVisible] = useState(12);

  useEffect(() => {
    setVisible(12);
  }, [selectedCategory, searchTerm, sort, maxPrice]);

  const sortedProducts = filteredProducts
    .filter((p) => !maxPrice || Number(p.price) <= Number(maxPrice))
    .sort((a, b) =>
      sort === "low"
        ? Number(a.price) - Number(b.price)
        : sort === "high"
          ? Number(b.price) - Number(a.price)
          : 0
    );
  const shownProducts = sortedProducts.slice(0, visible);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchInput.trim();
    router.push(
      trimmed ? `/collection?q=${encodeURIComponent(trimmed)}` : "/collection"
    );
  }

  function handleClearFilters() {
    setSearchDraft({ urlQuery: "", value: "" });
    setSelectedCategory("All");
    setMaxPrice("");
    router.push("/collection");
  }

  function handleQuickAdd(product: Product) {
    const newItem: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category || "MARS & CO.",
      price: `GHS ${Number(product.price).toFixed(2)}`,
      size: sizes[product.id] as BagItem["size"],
      image: product.image_url ?? undefined,
    };

    saveShoppingBag([...bagItems, newItem]);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1500);
  }

  function getProductBagCount(product: Product) {
    return bagItems.filter(
      (item) => (item.productId ?? item.name) === product.id
    ).length;
  }

  function handleRemoveFromBag(product: Product) {
    const index = bagItems.findIndex(
      (item) => (item.productId ?? item.name) === product.id
    );
    if (index === -1) return;
    saveShoppingBag(bagItems.filter((_, idx) => idx !== index));
  }

  const bagCount = bagItems.length;

  return (
    <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">
      <header className="border-b border-[#29251f]/10 bg-[#f7f3eb]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 sm:px-10">
          <BrandLogo src="/logo.jpeg" size="lg" showWordmark={false} />

          <div className="hidden items-center gap-4 md:flex">
            <Link href="/" className="text-sm hover:underline">
              Home
            </Link>
            <DashboardLink />
            <CartIcon count={bagCount} />
          </div>
          <StorefrontMobileMenu bagItemCount={bagCount} />
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12 sm:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#806d53]">
              Storefront
            </p>
            <h1 className="mt-2 font-serif text-4xl sm:text-5xl">
              Collection
            </h1>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full max-w-md items-center gap-2"
          >
            <div className="flex w-full items-center rounded-full border border-[#29251f]/20 bg-white px-4 py-2 focus-within:border-[#343d30]">
              <input
                type="text"
                value={searchInput}
                onChange={(e) =>
                  setSearchDraft({ urlQuery: initialQuery, value: e.target.value })
                }
                placeholder="Search pieces..."
                className="w-full bg-transparent text-sm outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft({ urlQuery: initialQuery, value: "" });
                    if (searchTerm) router.push("/collection");
                  }}
                  aria-label="Clear search"
                  className="ml-2 text-xs text-[#806d53] hover:text-[#29251f]"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#343d30] px-5 py-2.5 text-sm text-white transition hover:bg-[#252c22]"
            >
              Search
            </button>
          </form>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-[#343d30] text-white"
                    : "bg-white text-[#29251f] hover:bg-[#eee8dd]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-full border border-[#29251f]/20 bg-white px-4 py-2"
          >
            <option value="newest">Newest first</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
          <input
            type="number"
            min="0"
            aria-label="Maximum price in GHS"
            placeholder="Max price (GHS)"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-36 rounded-full border border-[#29251f]/20 bg-white px-4 py-2"
          />
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="h-72 rounded-[1.5rem] bg-[#e8dfd1]" />
                <div className="mt-3 h-4 w-32 rounded bg-[#ded3c1]" />
              </div>
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-[#29251f]/10 bg-white p-10 text-center">
            <p className="font-serif text-2xl">No pieces match that search</p>
            <p className="mt-2 text-sm text-[#6b655c]">
              {searchTerm
                ? `Nothing came up for "${searchTerm}". Try another keyword or reset filters.`
                : "Try another category or check back for new studio drops."}
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 rounded-full bg-[#343d30] px-6 py-2.5 text-xs font-medium text-white transition hover:bg-[#252c22]"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {shownProducts.map((product) => {
              const productCount = getProductBagCount(product);

              return (
                <article
                  key={product.id}
                  className="group flex flex-col rounded-[1.5rem] bg-white p-3 shadow-sm transition hover:shadow-md"
                >
                  <Link
                    href={`/products/${product.id}`}
                    className="block overflow-hidden rounded-2xl bg-[#e8dfd1]"
                  >
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      fallbackSrc="/IMG_9221.PNG"
                      className="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#806d53]">
                        {product.category}
                      </p>
                      <div className="mt-1 flex items-start justify-between gap-2">
                        <h2 className="font-serif text-lg leading-snug">
                          <Link
                            href={`/products/${product.id}`}
                            className="hover:text-[#806d53]"
                          >
                            {product.name}
                          </Link>
                        </h2>
                        <span className="shrink-0 text-sm font-medium">
                          GHS {Number(product.price).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div role="group" aria-label={"Select size for " + product.name} className="flex gap-1">
                        {["S", "M", "L", "XL", "2XL"].map((size) => (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={sizes[product.id] === size}
                            onClick={() => setSizes((prev) => ({ ...prev, [product.id]: size }))}
                            className={
                              "flex-1 rounded-full py-1 text-[11px] font-medium " +
                              (sizes[product.id] === size ? "bg-[#29251f] text-white" : "bg-[#f7f3eb] text-[#6b655c]")
                            }
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                      {!sizes[product.id] && (
                        <p className="text-[11px] text-[#806d53]">Choose a size to add to bag</p>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          disabled={!sizes[product.id]}
                          style={{ opacity: sizes[product.id] ? 1 : 0.5 }}
                          className="flex-1 rounded-full bg-[#343d30] px-4 py-2 text-center text-xs font-medium text-white transition hover:bg-[#252c22]"
                        >
                          {addedId === product.id
                            ? "Added ✓"
                            : productCount > 0
                              ? `Add to bag (${productCount})`
                              : "Add to bag"}
                        </button>
                        <Link
                          href={`/products/${product.id}`}
                          className="rounded-full border border-[#29251f]/20 px-3 py-2 text-xs text-[#29251f] transition hover:bg-[#f7f3eb]"
                        >
                          Details
                        </Link>
                      </div>

                      {productCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFromBag(product)}
                          className="w-full rounded-full border border-[#29251f]/15 px-3 py-1.5 text-[11px] font-medium text-[#6b655c] transition hover:border-[#29251f]/35 hover:text-[#29251f]"
                        >
                          Remove from bag
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {!loading && sortedProducts.length > visible && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setVisible((v) => v + 12)}
              className="rounded-full bg-[#343d30] px-6 py-3 text-sm text-white"
            >
              Load more
            </button>
          </div>
        )}

      </section>
    </main>
  );
}

export default function CollectionPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f7f3eb] px-6 py-12 text-sm text-[#6b655c] sm:px-10">
          Loading collection...
        </main>
      }
    >
      <CollectionContent />
    </Suspense>
  );
}