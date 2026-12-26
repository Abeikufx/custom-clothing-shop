"use client";

import { useEffect, useState } from "react";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";
import { saveShoppingBag, useShoppingBag } from "@/lib/shopping-bag";

export function CompleteTheLook({ product }: { product: CatalogProduct }) {
  const { items } = useShoppingBag();
  const [pairings, setPairings] = useState<CatalogProduct[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void loadCatalogProducts({ limit: 12 }).then((rows) => {
      setPairings(rows.filter((row) => row.id !== product.id).slice(0, 3));
    });
  }, [product.id]);

  function addBundle(extra: CatalogProduct) {
    const bundleId = `bundle-${crypto.randomUUID()}`;
    saveShoppingBag([
      ...items,
      {
        productId: product.id,
        name: product.name,
        priceValue: Number(product.price),
        image: product.image_url ?? undefined,
        size: "M",
        bundleId,
      },
      {
        productId: extra.id,
        name: extra.name,
        priceValue: Number(extra.price),
        image: extra.image_url ?? undefined,
        size: "M",
        bundleId,
      },
    ]);
    setNotice("Bundle added with 10% off at checkout.");
  }

  if (pairings.length === 0) return null;

  return (
    <section className="mt-12">
      <p className="text-xs uppercase tracking-[0.18em] text-[#0d5ea8]">Complete the look</p>
      <h2 className="mt-2 font-serif text-3xl">Pair it and save 10%</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {pairings.map((item) => (
          <article key={item.id} className="rounded-2xl bg-white p-4">
            <img src={item.image_url || "/logo.jpeg"} alt="" className="h-36 w-full rounded-xl object-cover" />
            <p className="mt-3 font-medium">{item.name}</p>
            <p className="text-sm"><DisplayPrice amount={Number(item.price)} /></p>
            <button
              type="button"
              onClick={() => addBundle(item)}
              className="mt-3 rounded-full bg-[#0d5ea8] px-4 py-2 text-xs text-white"
            >
              Add bundle
            </button>
          </article>
        ))}
      </div>
      {notice && <p className="mt-3 text-sm text-[#0d5ea8]">{notice}</p>}
    </section>
  );
}
