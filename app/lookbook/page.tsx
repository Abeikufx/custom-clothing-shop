"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { LookbookStories } from "@/app/components/lookbook-stories";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";
import { editorialProducts } from "@/lib/lookbook-visuals";

export default function LookbookPage() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);

  useEffect(() => {
    void loadCatalogProducts({ limit: 24 }).then(setProducts);
  }, []);

  const editorial = useMemo(() => {
    const merch = editorialProducts(products);
    return merch.length ? merch : products.filter((product) => product.image_url);
  }, [products]);

  const capsules = [
    { title: "Harmattan Coast", products: editorial.slice(0, 4) },
    { title: "Harbour Lights", products: editorial.slice(4, 8) },
  ];

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Lookbook</p>
          <h1 className="mt-2 font-serif text-4xl">Seasonal capsules</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#2f5270]">
            Editorial stories from the Accra studio, shot on the live Graphic and Artist Merch drop.
          </p>
          <LookbookStories products={products} />
          <section className="mt-10 grid gap-6 lg:grid-cols-2">
            {capsules.map((capsule) => {
              const hero = capsule.products[0];
              return (
                <article key={capsule.title} className="overflow-hidden rounded-3xl bg-[#e8f4fc]">
                  <div className="relative">
                    {hero?.image_url ? (
                      <img src={hero.image_url} alt={hero.name} className="h-80 w-full object-cover" />
                    ) : (
                      <div className="flex h-80 items-center justify-center bg-[#d6ebf8] text-sm text-[#2f5270]">
                        Loading editorial looks…
                      </div>
                    )}
                    {hero && (
                      <Link
                        href={`/products/${hero.id}`}
                        className="absolute left-1/3 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#0d5ea8]"
                        aria-label={`Shop ${hero.name}`}
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">Seasonal capsule</p>
                    <h2 className="mt-2 font-serif text-3xl">{capsule.title}</h2>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {capsule.products.slice(0, 4).map((product) => (
                        <Link key={product.id} href={`/products/${product.id}`} className="overflow-hidden rounded-2xl bg-white text-sm">
                          {product.image_url ? (
                            <img src={product.image_url} alt="" className="h-28 w-full object-cover" />
                          ) : null}
                          <div className="p-3">
                            <p>{product.name}</p>
                            <DisplayPrice amount={Number(product.price)} />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
