"use client";

import { formatDisplayPrice } from "@/lib/currency";
import { useDisplayCurrency } from "@/app/components/currency-switcher";

export function DisplayPrice({ amount }: { amount: number }) {
  const currency = useDisplayCurrency();
  return <>{formatDisplayPrice(amount, currency)}</>;
}
