"use client";

import { useEffect, useState } from "react";
import { inferOccasion, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";
import { supabase } from "@/lib/supabase";

export function CompareDrawer({
  products,
  onClose,
}: {
  products: CatalogProduct[];
  onClose: () => void;
}) {
  const [ratings, setRatings] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    async function loadRatings() {
      const ids = products.map((product) => product.id);
      if (ids.length === 0) return;
      const { data } = await supabase
        .from("product_reviews")
        .select("product_id, rating")
        .in("product_id", ids);
      if (!active) return;
      const grouped: Record<string, number[]> = {};
      for (const row of data ?? []) {
        const id = String(row.product_id);
        grouped[id] = [...(grouped[id] ?? []), Number(row.rating)];
      }
      const next: Record<string, string> = {};
      for (const product of products) {
        const values = grouped[product.id] ?? [];
        next[product.id] = values.length
          ? (values.reduce((sum, rating) => sum + rating, 0) / values.length).toFixed(1)
          : "No reviews yet";
      }
      setRatings(next);
    }
    void loadRatings();
    return () => {
      active = false;
    };
  }, [products]);

  if (products.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="Close comparison" className="absolute inset-0 bg-[#062033]/45" onClick={onClose} />
      <aside className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-[#f7fbfd] p-5 pb-20 text-[#06243d] shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-full sm:max-w-3xl sm:rounded-none sm:pb-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Compare pieces</h2>
          <button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-sm hover:bg-[#d7eef4]">
            Close
          </button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className="rounded-2xl bg-white p-4 text-sm">
              <img src={product.image_url || "/logo.jpeg"} alt="" className="h-36 w-full rounded-xl object-cover" />
              <h3 className="mt-3 font-serif text-lg">{product.name}</h3>
              <dl className="mt-3 space-y-1">
                <div className="flex justify-between gap-2"><dt>Price</dt><dd><DisplayPrice amount={Number(product.price)} /></dd></div>
                <div className="flex justify-between gap-2"><dt>Fabric</dt><dd>{product.fabric || product.material || "Not listed"}</dd></div>
                <div className="flex justify-between gap-2"><dt>Occasion</dt><dd>{inferOccasion(product)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Sizes</dt><dd>{product.available_sizes || "S–2XL"}</dd></div>
                <div className="flex justify-between gap-2"><dt>Rating</dt><dd>{ratings[product.id] || "No reviews yet"}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      </aside>
    </div>
  );
}
