"use client";

import { useMemo, useSyncExternalStore } from "react";

export const clothingSizes = ["S", "M", "L", "XL", "2XL"] as const;

export type ClothingSize = (typeof clothingSizes)[number];

export type BagItem = {
  productId?: string;
  name: string;
  category?: string;
  price?: string;
  image?: string;
  size?: string;
};

const storageKey = "adwoa-bag";
const bagChangedEvent = "adwoa-bag-change";

export function isClothingSize(value: string | undefined): value is ClothingSize {
  return clothingSizes.some((size) => size === value);
}

export function getBagItemKey(item: BagItem) {
  return `${item.productId ?? item.name}::${item.size ?? ""}`;
}

function isBagItem(value: unknown): value is BagItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string"
  );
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
  try {
    return window.localStorage.getItem(storageKey) ?? "[]";
  } catch (error) {
    console.error("Could not read the saved bag:", error);
    return "[]";
  }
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
  window.localStorage.setItem(storageKey, JSON.stringify(items));
  window.dispatchEvent(new Event(bagChangedEvent));
}