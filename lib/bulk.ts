import { FABRICS, GARMENTS, PRINT_METHODS } from "@/lib/studio";

export const BULK_CAMPUSES = [
  "University of Ghana, Legon",
  "KNUST, Kumasi",
  "University of Cape Coast",
  "UCC halls",
  "Church group",
  "Concert / tour crew",
  "Corporate team",
] as const;

export function bulkDiscountRate(units: number) {
  if (units >= 100) return 0.32;
  if (units >= 50) return 0.25;
  if (units >= 25) return 0.18;
  if (units >= 10) return 0.1;
  return 0;
}

export function quoteBulkOrder(input: {
  garment: (typeof GARMENTS)[number]["id"];
  fabric: (typeof FABRICS)[number]["id"];
  printMethod: (typeof PRINT_METHODS)[number]["id"];
  quantity: number;
}) {
  const garment = GARMENTS.find((item) => item.id === input.garment) ?? GARMENTS[0];
  const fabric = FABRICS.find((item) => item.id === input.fabric) ?? FABRICS[0];
  const method = PRINT_METHODS.find((item) => item.id === input.printMethod) ?? PRINT_METHODS[0];
  const quantity = Math.max(0, Math.round(input.quantity) || 0);
  const unit = garment.base + fabric.fee + method.fee + 40;
  const subtotal = unit * quantity;
  const discountRate = bulkDiscountRate(quantity);
  const discount = Math.round(subtotal * discountRate * 100) / 100;
  return {
    unit,
    quantity,
    subtotal,
    discountRate,
    discount,
    total: Math.max(0, subtotal - discount),
  };
}
