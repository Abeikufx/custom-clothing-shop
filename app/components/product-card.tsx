"use client";

import Link from "next/link";
import { clothingSizes, formatPriceGhs, isClothingSize } from "@/lib/shopping-bag";
import { ProductImage } from "@/app/components/product-image";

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
  bagCount = 0,
  justAdded = false,
  onRemoveFromBag,
  variant = "grid",
  className = "",
}: ProductCardProps) {
  const priceLabel = formatPriceGhs(Number(product.price) || 0);
  const canAdd = isClothingSize(selectedSize);
  const imageHeight = variant === "compact" ? "h-56" : "h-64 sm:h-72";

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-sm transition hover:border-neutral-300 hover:shadow-md ${className}`}
    >
      <Link
        href={`/products/${product.id}`}
        className={`relative block overflow-hidden bg-[#ebe6dc] ${imageHeight}`}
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
          <div className="flex items-start justify-between gap-2">
            <h2 className="line-clamp-2 font-serif text-base leading-snug text-neutral-950 sm:text-lg">
              <Link
                href={`/products/${product.id}`}
                className="hover:text-[#806d53]"
              >
                {product.name}
              </Link>
            </h2>
            <span className="shrink-0 pt-0.5 text-sm font-medium text-neutral-900">
              {priceLabel}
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
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSizeChange(size)}
                    className={`flex-1 rounded-full py-1.5 text-[11px] font-medium transition ${
                      active
                        ? "bg-[#141712] text-white"
                        : "bg-[#f7f3eb] text-[#6b655c] hover:bg-[#ebe6dc]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {!canAdd && (
              <p className="text-[11px] text-[#806d53]">
                Choose a size to add to bag
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onAddToBag}
                aria-disabled={!canAdd}
                className={`flex-1 rounded-full bg-[#343d30] px-4 py-2.5 text-center text-xs font-medium text-white transition hover:bg-[#252c22] ${
                  canAdd ? "" : "opacity-70"
                }`}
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
                  className="rounded-full border border-black/15 px-3 py-2.5 text-xs transition hover:bg-[#f7f3eb]"
                >
                  −
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <Link
            href={`/products/${product.id}`}
            className="mt-3 inline-flex items-center text-xs font-medium uppercase tracking-[0.14em] text-[#343d30] underline-offset-4 hover:underline"
          >
            View details
          </Link>
        )}
      </div>
    </article>
  );
}
