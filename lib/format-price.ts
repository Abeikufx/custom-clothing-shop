/** Storefront currency label. Keep all customer-facing prices on this helper. */
export function formatPriceGhs(amount: number): string {
  const value = Number(amount);
  return `GHS ${(Number.isFinite(value) ? value : 0).toFixed(2)}`;
}
