"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadCatalogProducts, inferOccasion, type CatalogProduct } from "@/lib/catalog";
import { readRecentlyViewedIds } from "@/lib/recently-viewed";
import { DisplayPrice } from "@/app/components/display-price";
import { supabase } from "@/lib/supabase";

export function RecommendedProducts({
  title = "Recommended for You",
  excludeId,
}: {
  title?: string;
  excludeId?: string;
}) {
  const [items, setItems] = useState<CatalogProduct[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const catalog = await loadCatalogProducts({ limit: 40 });
      const viewed = readRecentlyViewedIds();
      const viewedProducts = catalog.filter((product) => viewed.includes(product.id));
      const categories = new Set(viewedProducts.map((product) => product.category));
      const occasions = new Set(viewedProducts.map((product) => inferOccasion(product)));

      const {
        data: { user },
      } = await supabase.auth.getUser();
      let wishIds: string[] = [];
      if (user) {
        const wishes = await supabase.from("wishlist_items").select("product_id").eq("user_id", user.id);
        wishIds = (wishes.data ?? []).map((row) => row.product_id);
      }

      const ranked = catalog
        .filter((product) => product.id !== excludeId)
        .map((product) => {
          let score = 0;
          if (viewed.includes(product.id)) score += 3;
          if (wishIds.includes(product.id)) score += 4;
          if (categories.has(product.category)) score += 2;
          if (occasions.has(inferOccasion(product))) score += 2;
          if (product.is_featured || product.is_editors_pick) score += 1;
          return { product, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((row) => row.product);

      if (active) setItems(ranked);
    }
    void load();
    return () => {
      active = false;
    };
  }, [excludeId]);

  if (!items.length) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h2 className="font-serif text-2xl text-[#06243d]">{title}</h2>
      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((product) => (
          <Link key={product.id} href={`/products/${product.id}`} className="rounded-2xl bg-[#e8f4fc] p-3">
            <img src={product.image_url || "/logo.jpeg"} alt={product.name} className="h-40 w-full rounded-xl object-cover" />
            <p className="mt-2 text-sm">{product.name}</p>
            <p className="text-sm font-medium"><DisplayPrice amount={Number(product.price)} /></p>
          </Link>
        ))}
      </div>
    </section>
  );
}
