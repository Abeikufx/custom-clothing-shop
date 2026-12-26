"use client";

import { useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { DisplayPrice } from "@/app/components/display-price";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { saveShoppingBag, useShoppingBag } from "@/lib/shopping-bag";
import { loadMerchBundles, type MerchBundle } from "@/lib/wave2-data";
import { MysteryBoxPicker } from "@/app/components/mystery-box-picker";

export default function BundlesPage() {
  const { items } = useShoppingBag();
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [tourBundles, setTourBundles] = useState<MerchBundle[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void loadCatalogProducts({ limit: 12 }).then(setProducts);
    void loadMerchBundles().then(setTourBundles);
  }, []);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 4)
    );
  }

  function addBundle() {
    const chosen = products.filter((product) => selected.includes(product.id));
    if (chosen.length < 2) {
      setNotice("Pick at least two pieces to build a bundle.");
      return;
    }
    const bundleId = `bundle-${crypto.randomUUID()}`;
    saveShoppingBag([
      ...items,
      ...chosen.map((product) => ({
        productId: product.id,
        name: product.name,
        priceValue: Number(product.price),
        image: product.image_url ?? undefined,
        size: "M",
        bundleId,
      })),
    ]);
    setNotice("Bundle added. Checkout applies 10% off when two or more pieces are in the bag.");
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Bundle builder</p>
          <h1 className="mt-2 font-serif text-4xl">Complete the look</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#2f5270]">
            Pair two or more complementary pieces and take 10% off the bundle at checkout.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {tourBundles.map((bundle) => (
              <article key={bundle.slug} className="rounded-3xl bg-[#e8f4fc] p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">
                  Remaining edition {bundle.remaining ?? "—"} / {bundle.edition_size ?? "—"}
                </p>
                <h2 className="mt-2 font-serif text-2xl">{bundle.title}</h2>
                <p className="mt-2 text-sm text-[#2f5270]">{bundle.description}</p>
                <p className="mt-3"><DisplayPrice amount={Number(bundle.price)} /></p>
              </article>
            ))}
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => {
              const active = selected.includes(product.id);
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => toggle(product.id)}
                  className={`rounded-2xl p-4 text-left ${active ? "bg-[#072a4a] text-white" : "bg-white"}`}
                >
                  <img src={product.image_url || "/logo.jpeg"} alt="" className="h-40 w-full rounded-xl object-cover" />
                  <p className="mt-3 font-medium">{product.name}</p>
                  <p className="text-sm"><DisplayPrice amount={Number(product.price)} /></p>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={addBundle} className="mt-6 rounded-full bg-[#0d5ea8] px-6 py-3 text-sm text-white">
            Add bundle to bag
          </button>
          {notice && <p className="mt-3 text-sm">{notice}</p>}
          <MysteryBoxPicker />
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
