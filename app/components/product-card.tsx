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
      className={`group flex flex-col overflow-hidden rounded-2xl border border-[#0b1f33]/8 bg-white/90 shadow-[0_12px_28px_-20px_rgba(11,31,51,0.45)] transition duration-300 hover:-translate-y-1 hover:border-[#176575]/25 hover:shadow-[0_18px_36px_-18px_rgba(23,101,117,0.4)] ${className}`}
    >
      <Link
        href={`/products/${product.id}`}
        className={`relative block overflow-hidden bg-[#d7e8ea] ${imageHeight}`}
        aria-label={`View ${product.name}`}
      >
        <ProductImage
          src={product.image_url}
          alt={product.name}
          fallbackSrc="/logo.jpeg"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.05]"
        />
        {product.category ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-[#0b1f33]/70 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white backdrop-blur-sm">
            {product.category}
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="line-clamp-2 font-serif text-base leading-snug text-[#122430] sm:text-lg">
              <Link
                href={`/products/${product.id}`}
                className="hover:text-[#176575]"
              >
                {product.name}
              </Link>
            </h2>
            <span className="shrink-0 pt-0.5 text-sm font-medium text-[#0b1f33]">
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
                        ? "bg-[#0b1f33] text-white"
                        : "bg-[#e8f1f3] text-[#4a616c] hover:bg-[#d7e8ea]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {!canAdd && (
              <p className="text-[11px] text-[#176575]">
                Choose a size to add to bag
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onAddToBag}
                disabled={!canAdd}
                className="flex-1 rounded-full bg-[#176575] px-4 py-2.5 text-center text-xs font-medium text-white transition hover:bg-[#114e5a] disabled:cursor-not-allowed disabled:opacity-50"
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
                  className="rounded-full border border-[#0b1f33]/15 px-3 py-2.5 text-xs transition hover:bg-[#e8f1f3]"
                >
                  −
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <Link
            href={`/products/${product.id}`}
            className="mt-3 inline-flex items-center text-xs font-medium uppercase tracking-[0.14em] text-[#176575] underline-offset-4 hover:underline"
          >
            View details
          </Link>
        )}
      </div>
    </article>
  );
}
