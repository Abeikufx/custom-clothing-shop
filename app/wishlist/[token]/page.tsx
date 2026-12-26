"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { DisplayPrice } from "@/app/components/display-price";
import { saveShoppingBag, useShoppingBag } from "@/lib/shopping-bag";

type SharedProduct = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  category: string | null;
};

function SharedWishlistContent() {
  const { token } = useParams<{ token: string }>();
  const { items } = useShoppingBag();
  const [title, setTitle] = useState("Shared wishlist");
  const [products, setProducts] = useState<SharedProduct[]>([]);
  const [message, setMessage] = useState("Loading wishlist...");

  useEffect(() => {
    void supabase.rpc("get_shared_wishlist", { p_token: token }).then(({ data, error }) => {
      if (error || !data) {
        setMessage("This wishlist link is unavailable.");
        return;
      }
      const payload = data as { title?: string; products?: SharedProduct[] };
      setTitle(payload.title || "Shared wishlist");
      setProducts(payload.products ?? []);
      setMessage(payload.products?.length ? "" : "This wishlist is empty.");
    });
  }, [token]);

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d]">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Drop a hint</p>
          <h1 className="mt-2 font-serif text-4xl">{title}</h1>
          {message && <p className="mt-4 text-sm">{message}</p>}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <article key={product.id} className="rounded-3xl bg-white p-4">
                <img src={product.image_url || "/logo.jpeg"} alt="" className="h-48 w-full rounded-2xl object-cover" />
                <h2 className="mt-3 font-serif text-xl">{product.name}</h2>
                <p className="text-sm"><DisplayPrice amount={Number(product.price)} /></p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
                    onClick={() =>
                      saveShoppingBag([
                        ...items,
                        {
                          productId: product.id,
                          name: product.name,
                          priceValue: Number(product.price),
                          image: product.image_url ?? undefined,
                          size: "M",
                        },
                      ])
                    }
                  >
                    Buy as a gift
                  </button>
                  <Link href={`/products/${product.id}`} className="rounded-full border px-4 py-2 text-sm">
                    View
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function SharedWishlistPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading wishlist...</main>}>
      <SharedWishlistContent />
    </Suspense>
  );
}
