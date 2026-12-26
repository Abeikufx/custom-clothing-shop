"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { LookbookStories } from "@/app/components/lookbook-stories";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";

export default function LookbookPage() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);

  useEffect(() => {
    void loadCatalogProducts({ limit: 8 }).then(setProducts);
  }, []);

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Lookbook</p>
          <h1 className="mt-2 font-serif text-4xl">Seasonal capsules</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#2f5270]">
            Editorial stories from the Accra studio, with shoppable pins on each look.
          </p>
          <LookbookStories />
          <section className="mt-10 grid gap-6 lg:grid-cols-2">
            {["Harmattan Coast", "Harbour Lights"].map((title, index) => (
              <article key={title} className="overflow-hidden rounded-3xl bg-[#e8f4fc]">
                <div className="relative">
                  <img src="/hero/campaign.PNG" alt="" className="h-80 w-full object-cover" />
                  {products[index] && (
                    <Link
                      href={`/products/${products[index].id}`}
                      className="absolute left-1/3 top-1/2 h-6 w-6 rounded-full border-2 border-white bg-[#0d5ea8]"
                      aria-label={`Shop ${products[index].name}`}
                    />
                  )}
                </div>
                <div className="p-5">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">Seasonal capsule</p>
                  <h2 className="mt-2 font-serif text-3xl">{title}</h2>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {products.slice(index * 2, index * 2 + 2).map((product) => (
                      <Link key={product.id} href={`/products/${product.id}`} className="rounded-2xl bg-white p-3 text-sm">
                        <p>{product.name}</p>
                        <DisplayPrice amount={Number(product.price)} />
                      </Link>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
