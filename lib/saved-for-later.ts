import type { BagItem } from "@/lib/shopping-bag";
import { getBagItemKey } from "@/lib/shopping-bag";

const KEY = "mars-saved-for-later";
const EVENT = "mars-saved-for-later-change";

export function readSavedForLaterRaw() {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function parseSavedForLater(raw: string): BagItem[] {
  try {
    const stored = JSON.parse(raw);
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function subscribeSavedForLater(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(EVENT, onStoreChange);
  };
}

export function storeSavedForLater(next: BagItem[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

export function uniqueSavedItems(items: BagItem[]) {
  return items.filter(
    (item, index) =>
      items.findIndex((other) => getBagItemKey(other) === getBagItemKey(item)) ===
      index
  );
}
