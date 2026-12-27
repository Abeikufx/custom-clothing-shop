"use client";

import { useSyncExternalStore } from "react";
import {
  CURRENCIES,
  readCurrency,
  saveCurrency,
  subscribeCurrency,
  type CurrencyCode,
} from "@/lib/currency";

export function useDisplayCurrency() {
  return useSyncExternalStore(subscribeCurrency, readCurrency, () => "GHS" as CurrencyCode);
}

export function CurrencySwitcher({ compact = false }: { compact?: boolean }) {
  const currency = useDisplayCurrency();

  return (
    <label className={`inline-flex items-center gap-2 text-xs ${compact ? "" : "uppercase tracking-[0.14em]"}`}>
      <span className="sr-only">Display currency</span>
      <select
        value={currency}
        onChange={(event) => saveCurrency(event.target.value as CurrencyCode)}
        className="whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-2 py-1 text-xs text-white"
        aria-label="Display currency"
      >
        {CURRENCIES.map((code) => (
          <option key={code} value={code} className="bg-[#e8f4fc] text-[#06243d]">
            {code}
          </option>
        ))}
      </select>
    </label>
  );
}
