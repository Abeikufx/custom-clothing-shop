"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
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
  description: string | null;
};

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f7f3eb] p-8 text-[#29251f]">
          Loading product...
        </main>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}

function ProductDetailsContent() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [notice, setNotice] = useState("");
  const { items: bagItems } = useShoppingBag();

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      const { data, error: productError } = await supabase
        .from("products")
        .select("id, name, category, price, image_url, description")
        .eq("id", id)
        .eq("is_active", true)
        .maybeSingle();

      if (cancelled) return;

      if (productError) {
        setError(productError.message);
      } else {
        setProduct(data);
      }

      setLoading(false);
    }

    void loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  function addToBag() {
    if (!product || !isClothingSize(selectedSize)) return;

    const item: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category,
      price: `GHS ${Number(product.price).toFixed(2)}`,
      image: product.image_url ?? undefined,
      size: selectedSize,
    };

    saveShoppingBag([...bagItems, item]);
    setNotice(`${product.name}, size ${selectedSize}, added to your bag.`);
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
        <div className="flex items-center gap-4">
          <Link href="/account" className="text-sm underline underline-offset-4">
            Sign in
          </Link>
          <Link
            href="/bag"
            className="rounded-full border border-[#29251f]/25 px-4 py-2 text-sm transition hover:bg-[#29251f] hover:text-white"
            aria-label={`Shopping bag with ${bagItems.length} items`}
          >
            Bag ({bagItems.length})
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 pb-16 sm:px-10">
        <Link
          href="/#collection"
          className="text-sm underline decoration-[#b6a58d] underline-offset-4"
        >
          Back to the collection
        </Link>

        {loading ? (
          <p className="mt-10 text-sm text-stone-600">Loading product...</p>
        ) : error ? (
          <p className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            Could not load this product: {error}
          </p>
        ) : !product ? (
          <section className="mt-10 rounded-2xl bg-white p-8">
            <h1 className="font-serif text-3xl">Product not found</h1>
            <p className="mt-3 text-sm text-stone-600">
              This item may have been removed or is no longer available.
            </p>
          </section>
        ) : (
          <section className="mt-8 grid gap-10 md:grid-cols-2 md:items-start md:gap-16">
            <div className="overflow-hidden rounded-[2rem] bg-[#e8dfd1]">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="max-h-[720px] min-h-[360px] w-full object-cover md:min-h-[560px]"
                />
              ) : (
                <div className="flex min-h-[360px] items-center justify-center text-sm text-stone-500 md:min-h-[560px]">
                  Image coming soon
                </div>
              )}
            </div>

            <div className="py-2 md:py-8">
              <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
                {product.category}
              </p>
              <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
                {product.name}
              </h1>
              <p className="mt-5 text-lg">
                GHS {Number(product.price).toFixed(2)}
              </p>
              <div className="mt-6 border-y border-[#29251f]/10 py-6 text-sm leading-7 text-[#6b655c]">
                {product.description?.trim() || (
                  <p>
                    A thoughtfully made piece designed for comfort, personal
                    style, and everyday wear.
                  </p>
                )}
              </div>

              <label className="mt-7 block text-sm">
                Choose your size
                <select
                  value={selectedSize}
                  onChange={(event) => {
                    setSelectedSize(event.target.value);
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
                onClick={addToBag}
                disabled={!isClothingSize(selectedSize)}
                className="mt-4 w-full rounded-full bg-[#343d30] px-6 py-3.5 text-sm text-white transition hover:bg-[#252c22] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add to bag
              </button>

              {notice && (
                <p role="status" className="mt-4 text-sm text-[#343d30]">
                  {notice}{" "}
                  <Link href="/bag" className="underline underline-offset-4">
                    View bag
                  </Link>
                </p>
              )}

              <p className="mt-6 text-xs leading-5 text-stone-500">
                Need a custom fit or have a question?{" "}
                <a
                  href="mailto:hello@adwoaatelier.com"
                  className="underline underline-offset-4"
                >
                  Get in touch
                </a>
                .
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
