import { clothingSizes } from "@/lib/shopping-bag";
import { isSizeAvailable, type CatalogProduct } from "@/lib/catalog";

export function unavailableSizesFor(product: Pick<CatalogProduct, "stock_by_size" | "stock_quantity">) {
  return clothingSizes.filter((size) => !isSizeAvailable(product as CatalogProduct, size));
}
