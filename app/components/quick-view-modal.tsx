"use client";

import Link from "next/link";
import { useState } from "react";
import {
  clothingSizes,
  formatPriceGhs,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";
import { isSizeAvailable, stockForSize, type CatalogProduct } from "@/lib/catalog";
import { openMiniCart } from "@/lib/mini-cart";
import { DisplayPrice } from "@/app/components/display-price";
import { lowStockLabel } from "@/lib/low-stock";

export function QuickViewModal({
  product,
  onClose,
}: {
  product: CatalogProduct;
  onClose: () => void;
}) {
  const { items } = useShoppingBag();
  const [size, setSize] = useState("");
  const [notice, setNotice] = useState("");

  function addToBag() {
    if (!isClothingSize(size) || !isSizeAvailable(product, size)) return;
    const item: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category || "MARS & CO.",
      priceValue: Number(product.price),
      price: formatPriceGhs(Number(product.price)),
      image: product.image_url ?? undefined,
      size,
    };
    saveShoppingBag([...items, item]);
    setNotice("Added to your bag.");
    openMiniCart();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#062033]/50 p-4 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#f7fbfd] p-5 shadow-2xl sm:p-8">
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="text-sm underline">
            Close
          </button>
        </div>
        <div className="mt-2 grid gap-6 md:grid-cols-2">
          <img
            src={product.image_url || "/logo.jpeg"}
            alt={product.name}
            className="aspect-[4/5] w-full rounded-2xl object-cover"
          />
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">
              {product.category}
            </p>
            <h2 className="mt-2 font-serif text-3xl">{product.name}</h2>
            <p className="mt-3"><DisplayPrice amount={Number(product.price)} /></p>
            {lowStockLabel(product, size) && (
              <p className="mt-1 text-xs text-[#0d5ea8]">{lowStockLabel(product, size)}</p>
            )}
            <p className="mt-4 text-sm leading-6 text-[#4d6a78]">
              {product.description?.trim() ||
                "A MARS & CO. piece made for everyday wear."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {clothingSizes.map((option) => {
                const available = isSizeAvailable(product, option);
                const stock = stockForSize(product, option);
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={!available}
                    onClick={() => setSize(option)}
                    className={`rounded-full px-3 py-2 text-sm ${
                      size === option
                        ? "bg-[#062033] text-white"
                        : "border border-[#0d6e8a]/20 bg-white"
                    } disabled:opacity-40`}
                  >
                    {option}
                    {stock !== null ? ` · ${stock}` : ""}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={addToBag}
              disabled={!isClothingSize(size)}
              className="mt-5 w-full rounded-full bg-[#0d6e8a] px-5 py-3 text-sm text-white disabled:opacity-50"
            >
              Add to bag
            </button>
            <Link
              href={`/products/${product.id}`}
              className="mt-3 block text-center text-sm underline"
            >
              View full details
            </Link>
            {notice && <p className="mt-3 text-sm text-[#0f6b5c]">{notice}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
