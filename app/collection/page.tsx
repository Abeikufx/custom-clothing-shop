"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/app/components/product-card";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import {
  formatPriceGhs,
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
  const categoryParam = searchParams.get("category") ?? "All";
  const selectedCategory = CATEGORIES.includes(categoryParam)
    ? categoryParam
    : "All";
  const sortParam = searchParams.get("sort") ?? "newest";
  const sort = ["newest", "low", "high"].includes(sortParam) ? sortParam : "newest";
  const maxPrice = searchParams.get("max") ?? "";
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchDraft, setSearchDraft] = useState<{ urlQuery: string; value: string }>({
    urlQuery: initialQuery,
    value: initialQuery,
  });
  const searchInput =
    searchDraft.urlQuery === initialQuery ? searchDraft.value : initialQuery;
  const [addedId, setAddedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [sizes, setSizes] = useState<Record<string, string>>({});

  function collectionHref(next: {
    q?: string;
    category?: string;
    sort?: string;
    max?: string;
  }) {
    const params = new URLSearchParams();
    const q = (next.q ?? searchInput).trim();
    const category = next.category ?? selectedCategory;
    const nextSort = next.sort ?? sort;
    const nextMax = next.max ?? maxPrice;
    if (q) params.set("q", q);
    if (category && category !== "All") params.set("category", category);
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);
    if (nextMax) params.set("max", nextMax);
    const query = params.toString();
    return query ? `/collection?${query}` : "/collection";
  }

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

  const searchTerm = searchInput.trim();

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

  const filterKey = `${selectedCategory}\0${searchTerm}\0${sort}\0${maxPrice}`;
  const [visibleState, setVisibleState] = useState({ key: filterKey, count: 12 });
  if (visibleState.key !== filterKey) {
    setVisibleState({ key: filterKey, count: 12 });
  }
  const visible = visibleState.key === filterKey ? visibleState.count : 12;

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
    router.push(collectionHref({ q: searchInput }));
  }

  function handleClearFilters() {
    setSearchDraft({ urlQuery: "", value: "" });
    setNotice("");
    router.push("/collection");
  }

  function handleQuickAdd(product: Product) {
    const size = sizes[product.id];
    if (!size) {
      setNotice(`Choose a size for ${product.name} first.`);
      return;
    }

    const priceNum = Number(product.price);
    const newItem: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category || "MARS & CO.",
      priceValue: priceNum,
      price: formatPriceGhs(priceNum),
      size: size as BagItem["size"],
      image: product.image_url ?? undefined,
    };

    saveShoppingBag([...bagItems, newItem]);
    setAddedId(product.id);
    setNotice(`${product.name}, size ${size}, added to your bag.`);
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

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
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
            className="flex w-full max-w-md items-center gap-2 md:hidden"
          >
            <div className="flex w-full items-center rounded-full border border-[#29251f]/20 bg-white px-4 py-2 focus-within:border-[#343d30]">
              <input
                type="text"
                value={searchInput}
                onChange={(e) =>
                  setSearchDraft({ urlQuery: initialQuery, value: e.target.value })
                }
                placeholder="Search pieces..."
                className="w-full bg-transparent text-sm outline-none focus-visible:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft({ urlQuery: initialQuery, value: "" });
                    router.push(collectionHref({ q: "" }));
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
                onClick={() => router.push(collectionHref({ category }))}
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
            onChange={(e) => router.push(collectionHref({ sort: e.target.value }))}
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
            onChange={(e) => router.replace(collectionHref({ max: e.target.value }))}
            className="w-36 rounded-full border border-[#29251f]/20 bg-white px-4 py-2"
          />
        </div>

        {notice && (
          <p
            role="status"
            className="mt-4 rounded-2xl bg-[#eee8dd] px-4 py-3 text-sm text-[#343d30]"
          >
            {notice}{" "}
            {notice.includes("added to your bag") ? (
              <Link href="/bag" className="underline underline-offset-4">
                View bag
              </Link>
            ) : null}
          </p>
        )}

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
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {shownProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                selectedSize={sizes[product.id] ?? ""}
                onSizeChange={(size) => {
                  setSizes((prev) => ({ ...prev, [product.id]: size }));
                  setNotice("");
                }}
                onAddToBag={() => handleQuickAdd(product)}
                bagCount={getProductBagCount(product)}
                justAdded={addedId === product.id}
                onRemoveFromBag={() => handleRemoveFromBag(product)}
              />
            ))}
          </div>
        )}
        {!loading && sortedProducts.length > visible && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() =>
                setVisibleState((current) => ({
                  key: filterKey,
                  count: current.count + 12,
                }))
              }
              className="rounded-full bg-[#343d30] px-6 py-3 text-sm text-white transition hover:bg-[#252c22]"
            >
              Load more
            </button>
          </div>
        )}
      </section>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function CollectionPage() {
  return (
    <Suspense
      fallback={
        <>
          <StorefrontHeader />
          <main className="min-h-screen bg-[#f7f3eb] px-6 py-12 text-sm text-[#6b655c] sm:px-10">
            Loading collection...
          </main>
          <StorefrontFooter />
        </>
      }
    >
      <CollectionContent />
    </Suspense>
  );
}