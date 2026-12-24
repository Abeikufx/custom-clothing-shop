"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import DashboardLink from "@/app/components/dashboard-link";
import StorefrontMobileMenu from "@/app/components/storefront-mobile-menu";
import { supabase } from "@/lib/supabase";
import {
  clothingSizes,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
  created_at: string;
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
  const { items: bagItems } = useShoppingBag();

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      let query = supabase
        .from("products")
        .select("id, name, category, price, image_url, created_at")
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
        return (
          new Date(second.created_at).getTime() -
          new Date(first.created_at).getTime()
        );
      });
  }, [maximumPrice, minimumPrice, products, searchQuery, sortOrder]);

  function addToBag(product: Product) {
    const size = selectedSizes[product.id];
    if (!isClothingSize(size)) return;

    const item: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category,
      price: `GHS ${Number(product.price).toFixed(2)}`,
      image: product.image_url ?? undefined,
      size,
    };

    saveShoppingBag([...bagItems, item]);
    setNotice(`${product.name}, size ${size}, added to your bag.`);
  }

  return (
    <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">
      <div className="bg-[#343d30] px-4 py-2 text-center text-xs tracking-wide text-white">
        Thoughtfully made in Ghana · Orders crafted with care
      </div>

      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-10">
        <Link href="/" className="font-serif text-2xl tracking-tight">
          MARS & <span className="italic">CO.</span>
        </Link>
        <nav className="hidden items-center gap-4 text-sm md:flex sm:gap-6">
          <Link href="/collection" className="hover:text-[#806d53]">
            Collection
          </Link>
          <Link href="/artist-merch" className="hover:text-[#806d53]">
            Artist Merch
          </Link>
          <Link href="/footballers" className="hover:text-[#806d53]">
            Footballers
          </Link>
          <DashboardLink />
          <Link href="/bag" className="underline underline-offset-4">
            Bag ({bagItems.length})
          </Link>
        </nav>
        <StorefrontMobileMenu bagItemCount={bagItems.length} />
      </header>

      <section className="mx-auto max-w-7xl px-6 pb-16 pt-8 sm:px-10">
        <Link
          href="/"
          className="text-sm underline decoration-[#b6a58d] underline-offset-4"
        >
          Back to shop
        </Link>
        <p className="mt-10 text-xs uppercase tracking-[0.24em] text-[#806d53]">
          MARS & CO. collections
        </p>
        <h1 className="mt-3 font-serif text-5xl sm:text-6xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-[#6b655c]">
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
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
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
            className="self-end rounded-xl border border-[#29251f]/20 px-4 py-3 text-sm transition hover:bg-[#f7f3eb]"
          >
            Clear filters
          </button>
        </div>

        {loading ? (
          <p className="mt-8 text-sm text-stone-600">Loading collection...</p>
        ) : products.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white p-6 text-sm text-stone-600">
            <p>No products are listed in this collection yet.</p>
            {category && (
              <p className="mt-2">
                Admins can add them under Products using the category{" "}
                <strong>{category}</strong>.
              </p>
            )}
          </div>
        ) : filteredProducts.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-white p-6 text-sm text-stone-600">
            No products match those filters. Try changing or clearing them.
          </p>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <article key={product.id} className="group">
                <Link
                  href={`/products/${product.id}`}
                  aria-label={`View details for ${product.name}`}
                  className="block overflow-hidden rounded-[1.5rem] bg-[#e8dfd1]"
                >
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-80 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-80 items-center justify-center text-sm text-stone-500">
                      Image coming soon
                    </div>
                  )}
                </Link>

                <div className="flex items-start justify-between gap-4 pt-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#806d53]">
                      {product.category}
                    </p>
                    <h2 className="mt-1 font-serif text-2xl transition hover:text-[#806d53]">
                      <Link href={`/products/${product.id}`}>
                        {product.name}
                      </Link>
                    </h2>
                  </div>
                  <span className="pt-1 text-sm">
                    GHS {Number(product.price).toFixed(2)}
                  </span>
                </div>

                <label className="mt-4 block text-sm">
                  Size
                  <select
                    value={selectedSizes[product.id] ?? ""}
                    onChange={(event) => {
                      setSelectedSizes((current) => ({
                        ...current,
                        [product.id]: event.target.value,
                      }));
                      setNotice("");
                    }}
                    className="mt-2 w-full rounded-full border border-[#29251f]/25 bg-transparent px-5 py-3"
                    aria-label={`Choose a size for ${product.name}`}
                  >
                    <option value="" disabled>
                      Select a size
                    </option>
                    {clothingSizes.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => addToBag(product)}
                  disabled={!isClothingSize(selectedSizes[product.id])}
                  className="mt-3 w-full rounded-full border border-[#29251f]/25 px-5 py-3 text-sm transition hover:bg-[#343d30] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add to bag
                </button>
              </article>
            ))}
          </div>
        )}

        {notice && (
          <p role="status" className="mt-6 text-sm text-[#343d30]">
            {notice}{" "}
            <Link href="/bag" className="underline underline-offset-4">
              View bag
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
