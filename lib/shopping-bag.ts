"use client";

import { useMemo, useSyncExternalStore } from "react";
import { formatPriceGhs } from "@/lib/format-price";

export { formatPriceGhs };

export const clothingSizes = ["S", "M", "L", "XL", "2XL"] as const;

export type ClothingSize = (typeof clothingSizes)[number];

export type BagItem = {
  productId?: string;
  name: string;
  category?: string;
  /** Numeric price in GHS. Prefer this over the legacy string form. */
  priceValue?: number;
  /** @deprecated Prefer priceValue. Kept for backward compatibility with existing localStorage. */
  price?: string;
  image?: string;
  size?: string;
  bundleId?: string;
};

const storageKey = "mars-co-bag";
const legacyStorageKey = "adwoa-bag";
const bagChangedEvent = "mars-co-bag-change";

export function isClothingSize(value: string | undefined): value is ClothingSize {
  return clothingSizes.some((size) => size === value);
}

export function getBagItemKey(item: BagItem) {
  return `${item.productId ?? item.name}::${item.size ?? ""}`;
}

/** Resolve a display price from either the numeric or legacy string field. */
export function getBagItemPrice(item: BagItem): number {
  if (typeof item.priceValue === "number" && Number.isFinite(item.priceValue)) {
    return item.priceValue;
  }
  if (typeof item.price === "string") {
    const parsed = Number(item.price.replace(/[^\d.]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function isBagItem(value: unknown): value is BagItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof (value as { name: unknown }).name === "string"
  );
}

function readRawBag(): string {
  try {
    const current = window.localStorage.getItem(storageKey);
    if (current !== null) return current;

    // One-time migration from the old "adwoa-bag" key
    const legacy = window.localStorage.getItem(legacyStorageKey);
    if (legacy !== null) {
      window.localStorage.setItem(storageKey, legacy);
      window.localStorage.removeItem(legacyStorageKey);
      return legacy;
    }
    return "[]";
  } catch (error) {
    console.error("Could not read the saved bag:", error);
    return "[]";
  }
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(bagChangedEvent, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(bagChangedEvent, onStoreChange);
  };
}

function getSnapshot() {
  return readRawBag();
}

function getServerSnapshot() {
  return null;
}

export function useShoppingBag() {
  const serializedBag = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const items = useMemo(() => {
    if (!serializedBag) return [];

    try {
      const saved: unknown = JSON.parse(serializedBag);
      return Array.isArray(saved) ? saved.filter(isBagItem) : [];
    } catch (error) {
      console.error("Could not load the saved bag:", error);
      return [];
    }
  }, [serializedBag]);

  return { items, loaded: serializedBag !== null };
}

export function saveShoppingBag(items: BagItem[]) {
  try {
    const previous = readRawBag();
    window.localStorage.setItem(storageKey, JSON.stringify(items));
    window.dispatchEvent(new Event(bagChangedEvent));
    try {
      const before = JSON.parse(previous);
      if (Array.isArray(before) && items.length > before.length) {
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          navigator.vibrate(15);
        }
      }
    } catch {
      // Ignore haptic or parse issues.
    }
  } catch (error) {
    console.error("Could not save the bag:", error);
  }
}
