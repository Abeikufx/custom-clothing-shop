"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/app/components/product-card";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import {
  formatPriceGhs,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";
import { unavailableSizesFor } from "@/lib/quick-add";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
  created_at: string;
  stock_quantity?: number | null;
  stock_by_size?: Record<string, number> | null;
};

export default function ProductCollection({
  category,
  title,
  description,
}: {
  category?: string;
  title: string;
  description: string;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(
    {}
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [notice, setNotice] = useState("");
  const [visible, setVisible] = useState(12);
  const { items: bagItems } = useShoppingBag();

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      let query = supabase
        .from("products")
        .select("id, name, category, price, image_url, created_at, stock_quantity, stock_by_size")
        .eq("is_active", true)
        .order("created_at", { ascending: true });

      if (category) {
        query = query.ilike("category", category);
      }

      const { data, error: loadError } = await query;

      if (!active) return;

      if (loadError) {
        setError(loadError.message);
      } else {
        setProducts((data ?? []) as Product[]);
      }

      setLoading(false);
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, [category]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    const minimum = minimumPrice === "" ? null : Number(minimumPrice);
    const maximum = maximumPrice === "" ? null : Number(maximumPrice);

    return products
      .filter((product) => {
        const matchesSearch =
          !query ||
          product.name.toLocaleLowerCase().includes(query) ||
          product.category.toLocaleLowerCase().includes(query);
        const price = Number(product.price);

        return (
          matchesSearch &&
          (minimum === null || price >= minimum) &&
          (maximum === null || price <= maximum)
        );
      })
      .sort((first, second) => {
        if (sortOrder === "price-low") {
          return Number(first.price) - Number(second.price);
        }
        if (sortOrder === "price-high") {
          return Number(second.price) - Number(first.price);
        }
        if (sortOrder === "oldest") {
          return (
            new Date(first.created_at).getTime() -
            new Date(second.created_at).getTime()
          );
        }
        return (
          new Date(second.created_at).getTime() -
          new Date(first.created_at).getTime()
        );
      });
  }, [maximumPrice, minimumPrice, products, searchQuery, sortOrder]);

  function addToBag(product: Product) {
    const size = selectedSizes[product.id];
    if (!isClothingSize(size)) return;

    const priceNum = Number(product.price);
    const item: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category,
      priceValue: priceNum,
      price: formatPriceGhs(priceNum),
      image: product.image_url ?? undefined,
      size,
    };

    saveShoppingBag([...bagItems, item]);
    setNotice(`${product.name}, size ${size}, added to your bag.`);
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen bg-[#eef6f9] text-[#0c2430]">
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <Link
          href="/collection"
          className="text-sm underline decoration-[#b6a58d] underline-offset-4"
        >
          Back to collection
        </Link>
        <p className="mt-10 text-xs uppercase tracking-[0.24em] text-[#0d6e8a]">
          MARS & CO. collections
        </p>
        <h1 className="mt-3 font-serif text-5xl sm:text-6xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-[#4d6a78]">
          {description}
        </p>

        {error && (
          <p className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            Could not load this collection: {error}
          </p>
        )}

        <div className="mt-8 grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-sm lg:col-span-2">
            Search this collection
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Product name"
              className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
            />
          </label>
          <label className="text-sm">
            Min price (GHS)
            <input
              type="number"
              min="0"
              step="0.01"
              value={minimumPrice}
              onChange={(event) => setMinimumPrice(event.target.value)}
              className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
            />
          </label>
          <label className="text-sm">
            Max price (GHS)
            <input
              type="number"
              min="0"
              step="0.01"
              value={maximumPrice}
              onChange={(event) => setMaximumPrice(event.target.value)}
              className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
            />
          </label>
          <label className="text-sm">
            Sort by
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="popularity">Popularity</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setMinimumPrice("");
              setMaximumPrice("");
              setSortOrder("newest");
            }}
            className="self-end rounded-xl border border-[#0c2430]/20 px-4 py-3 text-sm transition hover:bg-[#eef6f9]"
          >
            Clear filters
          </button>
        </div>

        {loading ? (
          <p className="mt-8 text-sm text-stone-600">Loading collection...</p>
        ) : products.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white p-6 text-sm text-stone-600">
            <p>No pieces are listed in this collection yet.</p>
            <p className="mt-2">
              Check back soon, or browse the full collection in the meantime.
            </p>
            <Link
              href="/collection"
              className="mt-4 inline-block rounded-full bg-[#0d6e8a] px-5 py-2.5 text-sm text-white"
            >
              Browse collection
            </Link>
          </div>
        ) : filteredProducts.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-white p-6 text-sm text-stone-600">
            No products match those filters. Try changing or clearing them.
          </p>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.slice(0, visible).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                selectedSize={selectedSizes[product.id] ?? ""}
                onSizeChange={(size) => {
                  setSelectedSizes((current) => ({
                    ...current,
                    [product.id]: size,
                  }));
                  setNotice("");
                }}
                onAddToBag={() => addToBag(product)}
                unavailableSizes={unavailableSizesFor(product)}
              />
            ))}
          </div>
        )}
        {!loading && filteredProducts.length > visible && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setVisible((count) => count + 12)}
              className="rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white"
            >
              Load more
            </button>
          </div>
        )}

        {notice && (
          <p role="status" className="mt-6 text-sm text-[#0d6e8a]">
            {notice}{" "}
            <Link href="/bag" className="underline underline-offset-4">
              View bag
            </Link>
          </p>
        )}
      </section>
      </main>
      <StorefrontFooter />
    </>
  );
}
