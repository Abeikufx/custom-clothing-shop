"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductCard } from "@/app/components/product-card";
import { unavailableSizesFor } from "@/lib/quick-add";
import {
  formatPriceGhs,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
} from "@/lib/shopping-bag";

export interface ArrivalProduct {
  id: string;
  name: string;
  slug?: string | null;
  price?: number | null;
  currency?: string | null;
  image_url?: string | null;
  created_at?: string | null;
  is_published?: boolean | null;
  category?: string | null;
  stock_quantity?: number | null;
  stock_by_size?: Record<string, number> | null;
}

interface NewArrivalsSectionProps {
  products: ArrivalProduct[];
  limit?: number;
  title?: string;
  viewAllHref?: string;
}

export function NewArrivalsSection({
  products,
  limit = 4,
  title = "New Arrivals",
  viewAllHref = "/collection",
}: NewArrivalsSectionProps) {
  const { items: bagItems } = useShoppingBag();
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [addedId, setAddedId] = useState<string | null>(null);
  const items = products
    .filter((p) => p.is_published !== false)
    .sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, limit);

  if (items.length === 0) return null;

  function addToBag(product: ArrivalProduct) {
    const size = sizes[product.id];
    if (!isClothingSize(size) || typeof product.price !== "number") return;
    saveShoppingBag([
      ...bagItems,
      {
        productId: product.id,
        name: product.name,
        category: product.category || "MARS & CO.",
        priceValue: product.price,
        price: formatPriceGhs(product.price),
        size,
        image: product.image_url ?? undefined,
      },
    ]);
    setAddedId(product.id);
    window.setTimeout(() => setAddedId((prev) => (prev === product.id ? null : prev)), 1500);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="sea-eyebrow">Just Dropped</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#072a4a] sm:text-3xl">
            {title}
          </h2>
        </div>
        <Link
          href={viewAllHref}
          className="text-sm font-medium text-[#0d5ea8] underline-offset-4 hover:underline"
        >
          View all
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {items.map((product) => (
          <ProductCard
            key={product.id}
            product={{
              id: product.id,
              name: product.name,
              category: product.category,
              price: Number(product.price) || 0,
              image_url: product.image_url,
            }}
            variant="compact"
            selectedSize={sizes[product.id] ?? ""}
            onSizeChange={(size) => setSizes((prev) => ({ ...prev, [product.id]: size }))}
            onAddToBag={() => addToBag(product)}
            unavailableSizes={unavailableSizesFor(product)}
            justAdded={addedId === product.id}
            bagCount={bagItems.filter((item) => (item.productId ?? item.name) === product.id).length}
          />
        ))}
      </div>
    </section>
  );
}
