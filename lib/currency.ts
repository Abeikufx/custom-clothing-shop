export const CURRENCIES = ["GHS", "USD", "GBP", "EUR"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

/** Approximate GHS per 1 unit of foreign currency, for diaspora display only. */
export const GHS_PER_UNIT: Record<CurrencyCode, number> = {
  GHS: 1,
  USD: 15.5,
  GBP: 19.8,
  EUR: 16.8,
};

const STORAGE_KEY = "mars-display-currency";
const CHANGE_EVENT = "mars-currency-change";

export function isCurrencyCode(value: string | null | undefined): value is CurrencyCode {
  return CURRENCIES.some((code) => code === value);
}

export function readCurrency(): CurrencyCode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isCurrencyCode(stored) ? stored : "GHS";
  } catch {
    return "GHS";
  }
}

export function saveCurrency(code: CurrencyCode) {
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage failures.
  }
}

export function subscribeCurrency(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

export function convertFromGhs(amountGhs: number, currency: CurrencyCode) {
  const value = Number(amountGhs);
  const safe = Number.isFinite(value) ? value : 0;
  if (currency === "GHS") return safe;
  return safe / GHS_PER_UNIT[currency];
}

export function formatDisplayPrice(amountGhs: number, currency: CurrencyCode = "GHS") {
  const converted = convertFromGhs(amountGhs, currency);
  if (currency === "GHS") return `GHS ${converted.toFixed(2)}`;
  const symbol = currency === "USD" ? "$" : currency === "GBP" ? "£" : "€";
  return `${symbol}${converted.toFixed(2)}`;
}
