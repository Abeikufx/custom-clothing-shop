"use client";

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
    const priceNum = Number(product.price);
    const newItem: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category || "MARS & CO.",
      priceValue: priceNum,
      price: formatPriceGhs(priceNum),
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

  return (
    <>
      <StorefrontHeader />
      <main className="sea-page min-h-screen text-[#06243d]">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="sea-eyebrow">
              Storefront
            </p>
            <h1 className="mt-2 font-serif text-4xl text-[#072a4a] sm:text-5xl">
              Collection
            </h1>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full max-w-md items-center gap-2"
          >
            <div className="flex w-full items-center rounded-full border border-[#06243d]/20 bg-[#e8f4fc] px-4 py-2 focus-within:border-[#0d5ea8]">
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
                  className="ml-2 text-xs text-[#0d5ea8] hover:text-[#06243d]"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white transition hover:bg-[#0a4a86]"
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
                    ? "bg-[#0d5ea8] text-white"
                    : "bg-[#e8f4fc] text-[#06243d] hover:bg-[#d4ebf8]"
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
            className="rounded-full border border-[#06243d]/20 bg-[#e8f4fc] px-4 py-2"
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
            className="w-36 rounded-full border border-[#06243d]/20 bg-[#e8f4fc] px-4 py-2"
          />
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="h-72 rounded-[1.5rem] bg-[#8fb6d4]" />
                <div className="mt-3 h-4 w-32 rounded bg-[#7aa8c9]" />
              </div>
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-[#06243d]/10 bg-[#e8f4fc] p-10 text-center">
            <p className="font-serif text-2xl">No pieces match that search</p>
            <p className="mt-2 text-sm text-[#2f5270]">
              {searchTerm
                ? `Nothing came up for "${searchTerm}". Try another keyword or reset filters.`
                : "Try another category or check back for new studio drops."}
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 rounded-full bg-[#0d5ea8] px-6 py-2.5 text-xs font-medium text-white transition hover:bg-[#0a4a86]"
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
                onSizeChange={(size) =>
                  setSizes((prev) => ({ ...prev, [product.id]: size }))
                }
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
              className="rounded-full bg-[#0d5ea8] px-6 py-3 text-sm text-white"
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
        <main className="min-h-screen bg-[#d7eefb] px-6 py-12 text-sm text-[#2f5270] sm:px-10">
          Loading collection...
        </main>
      }
    >
      <CollectionContent />
    </Suspense>
  );
}