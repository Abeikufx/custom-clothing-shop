"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  formatPriceGhs,
  getBagItemKey,
  getBagItemPrice,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";
import {
  parseSavedForLater,
  readSavedForLaterRaw,
  storeSavedForLater,
  subscribeSavedForLater,
  uniqueSavedItems,
} from "@/lib/saved-for-later";
import { closeMiniCart, subscribeMiniCart } from "@/lib/mini-cart";
import { FreeShippingBar } from "@/app/components/free-shipping-bar";
import { DisplayPrice } from "@/app/components/display-price";
import { whatsappCartHref } from "@/lib/whatsapp-cart";
import { bagQualifiesForBundle, bundleDiscountAmount } from "@/lib/bundles";
import { useSyncExternalStore } from "react";

export function MiniCartDrawer() {
  const [open, setOpen] = useState(false);
  const { items: bagItems } = useShoppingBag();
  const savedRaw = useSyncExternalStore(
    subscribeSavedForLater,
    readSavedForLaterRaw,
    () => "[]"
  );
  const saved = useMemo(() => parseSavedForLater(savedRaw), [savedRaw]);

  useEffect(() => subscribeMiniCart(setOpen), []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeMiniCart();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const uniqueItems = bagItems.filter(
    (item, index, items) =>
      items.findIndex((other) => getBagItemKey(other) === getBagItemKey(item)) ===
      index
  );

  function quantity(item: BagItem) {
    return bagItems.filter((bagItem) => getBagItemKey(bagItem) === getBagItemKey(item))
      .length;
  }

  function changeQuantity(item: BagItem, delta: number) {
    const key = getBagItemKey(item);
    if (delta > 0) {
      if (!isClothingSize(item.size)) return;
      saveShoppingBag([...bagItems, item]);
      return;
    }
    const index = bagItems.findIndex((bagItem) => getBagItemKey(bagItem) === key);
    if (index === -1) return;
    saveShoppingBag(bagItems.filter((_, itemIndex) => itemIndex !== index));
  }

  function removeItem(item: BagItem) {
    const key = getBagItemKey(item);
    saveShoppingBag(bagItems.filter((bagItem) => getBagItemKey(bagItem) !== key));
  }

  function saveForLater(item: BagItem) {
    const key = getBagItemKey(item);
    const units = bagItems.filter((bagItem) => getBagItemKey(bagItem) === key);
    if (storeSavedForLater([...saved, ...units])) removeItem(item);
  }

  function moveToBag(item: BagItem) {
    const key = getBagItemKey(item);
    saveShoppingBag([
      ...bagItems,
      ...saved.filter((savedItem) => getBagItemKey(savedItem) === key),
    ]);
    storeSavedForLater(saved.filter((savedItem) => getBagItemKey(savedItem) !== key));
  }

  const subtotal = uniqueItems.reduce(
    (total, item) => total + getBagItemPrice(item) * quantity(item),
    0
  );
  const bundleOff = bundleDiscountAmount(bagItems);
  const savedItems = uniqueSavedItems(saved);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close bag preview"
        className="absolute inset-0 bg-[#062033]/45"
        onClick={() => closeMiniCart()}
      />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-[#f7fbfd] text-[#0c2430] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#0d6e8a]/15 px-5 py-4">
          <h2 className="font-serif text-2xl">Your bag</h2>
          <button
            type="button"
            onClick={() => closeMiniCart()}
            className="rounded-full px-3 py-1 text-sm hover:bg-[#d7eef4]"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-4">
            <FreeShippingBar subtotal={subtotal} zoneId="accra" />
          </div>
          {uniqueItems.length === 0 ? (
            <p className="text-sm text-[#4d6a78]">Your bag is empty.</p>
          ) : (
            <ul className="space-y-4">
              {uniqueItems.map((item) => (
                <li
                  key={getBagItemKey(item)}
                  className="flex gap-3 rounded-2xl bg-white p-3"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt=""
                      className="h-20 w-16 rounded-xl object-cover"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{item.name}</p>
                    <p className="text-xs text-[#4d6a78]">
                      Size {item.size || "not selected"}
                    </p>
                    <p className="mt-1 text-sm">
                      <DisplayPrice amount={getBagItemPrice(item)} />
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, -1)}
                        className="h-7 w-7 rounded-full border border-[#0d6e8a]/20"
                      >
                        −
                      </button>
                      <span>{quantity(item)}</span>
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, 1)}
                        className="h-7 w-7 rounded-full border border-[#0d6e8a]/20"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => saveForLater(item)}
                        className="underline"
                      >
                        Save for later
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item)}
                        className="underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {savedItems.length > 0 && (
            <section className="mt-6">
              <h3 className="font-serif text-lg">Saved for later</h3>
              <ul className="mt-3 space-y-2">
                {savedItems.map((item) => (
                  <li
                    key={getBagItemKey(item)}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-sm"
                  >
                    <span>
                      {item.name} · {item.size || "size?"}
                    </span>
                    <button
                      type="button"
                      onClick={() => moveToBag(item)}
                      className="underline"
                    >
                      Move to bag
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="border-t border-[#0d6e8a]/15 px-5 py-4">
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <strong><DisplayPrice amount={subtotal} /></strong>
          </div>
          {bagQualifiesForBundle(bagItems) && (
            <p className="mt-2 text-xs text-[#0d6e8a]">Bundle 10% off at checkout (−{formatPriceGhs(bundleOff)})</p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              href="/bag"
              onClick={() => closeMiniCart()}
              className="rounded-full border border-[#0d6e8a]/25 px-4 py-3 text-center text-sm"
            >
              View bag
            </Link>
            <Link
              href="/checkout"
              onClick={() => closeMiniCart()}
              className="rounded-full bg-[#0d6e8a] px-4 py-3 text-center text-sm text-white"
            >
              Checkout
            </Link>
          </div>
          {uniqueItems.length > 0 && (
            <a
              href={whatsappCartHref({ items: bagItems, totalGhs: Math.max(0, subtotal - bundleOff) })}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block rounded-full border border-[#0d6e8a]/25 px-4 py-3 text-center text-sm"
            >
              Order via WhatsApp
            </a>
          )}
        </div>
      </aside>
    </div>
  );
}
