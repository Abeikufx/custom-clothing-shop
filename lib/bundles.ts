import type { BagItem } from "@/lib/shopping-bag";
import { getBagItemPrice } from "@/lib/shopping-bag";

export const BUNDLE_DISCOUNT_RATE = 0.1;

export function distinctProductCount(items: BagItem[]) {
  return new Set(items.map((item) => item.productId ?? item.name).filter(Boolean)).size;
}

export function bagQualifiesForBundle(items: BagItem[]) {
  return distinctProductCount(items) >= 2;
}

export function bundleDiscountAmount(items: BagItem[]) {
  if (!bagQualifiesForBundle(items)) return 0;
  const subtotal = items.reduce((sum, item) => sum + getBagItemPrice(item), 0);
  return Math.round(subtotal * BUNDLE_DISCOUNT_RATE * 100) / 100;
}

export function markBundleItems(items: BagItem[], bundleId: string): BagItem[] {
  return items.map((item) => ({ ...item, bundleId }));
}
