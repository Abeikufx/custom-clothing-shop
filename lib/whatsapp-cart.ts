import { getBagItemKey, getBagItemPrice, type BagItem } from "@/lib/shopping-bag";
import { formatPriceGhs } from "@/lib/format-price";
import { whatsappHref } from "@/lib/store-contact";

export function buildWhatsAppCartMessage(options: {
  items: BagItem[];
  totalGhs: number;
  zone?: string;
  ghanaPostGps?: string;
}) {
  const unique = options.items.filter(
    (item, index, list) =>
      list.findIndex((other) => getBagItemKey(other) === getBagItemKey(item)) === index
  );
  const lines = unique.map((item) => {
    const quantity = options.items.filter(
      (bagItem) => getBagItemKey(bagItem) === getBagItemKey(item)
    ).length;
    return `• ${quantity} × ${item.name} (size ${item.size || "TBC"}) — ${formatPriceGhs(getBagItemPrice(item) * quantity)}`;
  });

  return [
    "Hello MARS & CO., I would like to order:",
    ...lines,
    `GHS total: ${formatPriceGhs(options.totalGhs)}`,
    options.zone ? `Delivery zone: ${options.zone}` : "",
    options.ghanaPostGps ? `GhanaPostGPS: ${options.ghanaPostGps}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function whatsappCartHref(options: {
  items: BagItem[];
  totalGhs: number;
  zone?: string;
  ghanaPostGps?: string;
}) {
  return whatsappHref(buildWhatsAppCartMessage(options));
}
