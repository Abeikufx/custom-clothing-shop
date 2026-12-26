import { isUuid } from "@/lib/ids";

const KEY = "mars-recently-viewed";
const EVENT = "mars-recently-viewed-change";

export function readRecentlyViewedIds(): string[] {
  try {
    const stored = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(stored)
      ? stored.filter((value) => typeof value === "string" && isUuid(value))
      : [];
  } catch {
    return [];
  }
}

export function rememberRecentlyViewed(id: string) {
  if (!isUuid(id)) return;
  try {
    const next = [id, ...readRecentlyViewedIds().filter((value) => value !== id)].slice(
      0,
      8
    );
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Ignore private-mode storage failures.
  }
}

export function subscribeRecentlyViewed(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(EVENT, onStoreChange);
  };
}
