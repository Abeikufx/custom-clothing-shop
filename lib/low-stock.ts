import { stockForSize, type CatalogProduct } from "@/lib/catalog";

export const LOW_STOCK_THRESHOLD = 5;

export function lowestStock(product: CatalogProduct) {
  const bySize = product.stock_by_size;
  if (bySize && typeof bySize === "object") {
    const values = Object.values(bySize).map(Number).filter((value) => Number.isFinite(value));
    if (values.length) return Math.min(...values);
  }
  if (typeof product.stock_quantity === "number") return product.stock_quantity;
  return null;
}

export function isLowStock(product: CatalogProduct, size?: string) {
  const stock = size ? stockForSize(product, size) : lowestStock(product);
  return stock !== null && stock > 0 && stock <= LOW_STOCK_THRESHOLD;
}

export function lowStockLabel(product: CatalogProduct, size?: string) {
  const stock = size ? stockForSize(product, size) : lowestStock(product);
  if (stock === null || stock <= 0 || stock > LOW_STOCK_THRESHOLD) return null;
  return `Only ${stock} left`;
}
