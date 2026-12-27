"use client";

import Link from "next/link";
import { clothingSizes, isClothingSize } from "@/lib/shopping-bag";
import { ProductImage } from "@/app/components/product-image";
import { DisplayPrice } from "@/app/components/display-price";

export type ProductCardData = {
  id: string;
  name: string;
  category?: string | null;
  price: number;
  image_url?: string | null;
};

type ProductCardProps = {
  product: ProductCardData;
  /** Selected size for this product (controlled by parent). */
  selectedSize?: string;
  onSizeChange?: (size: string) => void;
  onAddToBag?: () => void;
  unavailableSizes?: string[];
  /** Optional count already in bag for this product. */
  bagCount?: number;
  /** Whether the last add action targeted this product. */
  justAdded?: boolean;
  onRemoveFromBag?: () => void;
  /** Layout density. */
  variant?: "grid" | "compact";
  className?: string;
};

export function ProductCard({
  product,
  selectedSize = "",
  onSizeChange,
  onAddToBag,
  unavailableSizes = [],
  bagCount = 0,
  justAdded = false,
  onRemoveFromBag,
  variant = "grid",
  className = "",
}: ProductCardProps) {
  const priceValue = Number(product.price) || 0;
  const canAdd = isClothingSize(selectedSize);
  const imageHeight = variant === "compact" ? "h-56" : "h-64 sm:h-72";

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-sm transition hover:border-neutral-300 hover:shadow-md ${className}`}
    >
      <Link
        href={`/products/${product.id}`}
        className={`relative block overflow-hidden bg-[#d7eef4] ${imageHeight}`}
        aria-label={`View ${product.name}`}
      >
        <ProductImage
          src={product.image_url}
          alt={product.name}
          fallbackSrc="/logo.jpeg"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
        {product.category ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">
            {product.category}
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
            <h2 className="font-serif text-base leading-snug text-neutral-950 sm:line-clamp-3 sm:text-lg">
              <Link
                href={`/products/${product.id}`}
                className="hover:text-[#0d6e8a]"
              >
                {product.name}
              </Link>
            </h2>
            <span className="text-sm font-medium text-neutral-900 sm:shrink-0 sm:pt-0.5">
              <DisplayPrice amount={priceValue} />
            </span>
          </div>
        </div>

        {onSizeChange && onAddToBag ? (
          <div className="mt-3 space-y-2">
            <div
              role="group"
              aria-label={`Select size for ${product.name}`}
              className="flex gap-1"
            >
              {clothingSizes.map((size) => {
                const active = selectedSize === size;
                const unavailable = unavailableSizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={active}
                    disabled={unavailable}
                    onClick={() => onSizeChange(size)}
                    data-size-chip=""
                    className={`min-h-11 flex-1 rounded-full border py-1 text-[10px] font-medium transition sm:min-h-8 sm:text-[11px] ${
                      unavailable
                        ? "cursor-not-allowed border-transparent bg-[#eef2f4] text-[#9aa8b0] line-through"
                        : active
                          ? "border-transparent bg-[#062033] text-white"
                          : "border-[#0d6e8a]/20 bg-[#eef6f9] text-[#4d6a78] hover:bg-[#d7eef4]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {!canAdd && (
              <p className="text-[11px] text-[#0d6e8a]">
                Choose a size to add to bag
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onAddToBag}
                disabled={!canAdd}
                className="flex-1 rounded-full bg-[#0d6e8a] px-3 py-2 text-center text-xs font-medium text-white transition hover:bg-[#0a3a52] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {justAdded
                  ? "Added ✓"
                  : bagCount > 0
                    ? `Add to bag (${bagCount})`
                    : "Add to bag"}
              </button>
              {bagCount > 0 && onRemoveFromBag ? (
                <button
                  type="button"
                  onClick={onRemoveFromBag}
                  aria-label={`Remove ${product.name} from bag`}
                  className="rounded-full border border-black/15 px-3 py-2.5 text-xs transition hover:bg-[#eef6f9]"
                >
                  −
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <Link
            href={`/products/${product.id}`}
            className="mt-3 inline-flex items-center text-xs font-medium uppercase tracking-[0.14em] text-[#0d6e8a] underline-offset-4 hover:underline"
          >
            View details
          </Link>
        )}
      </div>
    </article>
  );
}
