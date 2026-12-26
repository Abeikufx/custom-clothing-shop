"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import {
  formatPriceGhs,
  getBagItemKey,
  getBagItemPrice,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";
import { readConsent, saveConsent } from "@/lib/consent";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

function readSavedRaw() {
  try {
    return window.localStorage.getItem("mars-saved-for-later") ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribeSaved(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("mars-saved-for-later-change", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("mars-saved-for-later-change", onStoreChange);
  };
}

function parseSaved(raw: string): BagItem[] {
  try {
    const stored = JSON.parse(raw);
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export default function BagPage() {
  const { items: bagItems, loaded } = useShoppingBag();

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("saved");
    if (!token) return;
    void supabase.from("saved_cart_links").select("bag").eq("token", token).maybeSingle().then(({ data }) => {
      if (Array.isArray(data?.bag) && data.bag.length) saveShoppingBag(data.bag as BagItem[]);
    });
  }, []);

  function getQuantity(item: BagItem) {
    return bagItems.filter(
      (bagItem) => getBagItemKey(bagItem) === getBagItemKey(item)
    ).length;
  }

  function getPrice(item: BagItem) {
    return getBagItemPrice(item);
  }

  function increaseQuantity(item: BagItem) {
    if (isClothingSize(item.size)) {
      saveShoppingBag([...bagItems, item]);
    }
  }

  function decreaseQuantity(item: BagItem) {
    const itemKey = getBagItemKey(item);
    const index = bagItems.findIndex(
      (bagItem) => getBagItemKey(bagItem) === itemKey
    );
    if (index === -1) return;

    saveShoppingBag(bagItems.filter((_, itemIndex) => itemIndex !== index));
  }

  function removeItem(item: BagItem) {
    const itemKey = getBagItemKey(item);
    saveShoppingBag(
      bagItems.filter((bagItem) => getBagItemKey(bagItem) !== itemKey)
    );
  }

  const savedRaw = useSyncExternalStore(
    subscribeSaved,
    readSavedRaw,
    () => "[]"
  );
  const saved = useMemo(() => parseSaved(savedRaw), [savedRaw]);

  function storeSaved(next: BagItem[]) {
    try {
      window.localStorage.setItem("mars-saved-for-later", JSON.stringify(next));
      window.dispatchEvent(new Event("mars-saved-for-later-change"));
    } catch {
      return false;
    }
    return true;
  }

  function saveForLater(item: BagItem) {
    const key = getBagItemKey(item);
    const units = bagItems.filter((i) => getBagItemKey(i) === key);
    if (storeSaved([...saved, ...units])) removeItem(item);
  }

  function moveToBag(item: BagItem) {
    const key = getBagItemKey(item);
    saveShoppingBag([...bagItems, ...saved.filter((i) => getBagItemKey(i) === key)]);
    storeSaved(saved.filter((i) => getBagItemKey(i) !== key));
  }

  const savedItems = saved.filter(
    (item, index) => saved.findIndex((o) => getBagItemKey(o) === getBagItemKey(item)) === index
  );

  function changeSize(item: BagItem, size: string) {
    const key = getBagItemKey(item);
    saveShoppingBag(
      bagItems.map((i) =>
        getBagItemKey(i) === key ? { ...i, size: size as BagItem["size"] } : i
      )
    );
  }

  const uniqueItems = bagItems.filter(
    (item, index, items) =>
      items.findIndex(
        (other) => getBagItemKey(other) === getBagItemKey(item)
      ) === index
  );

  const subtotal = uniqueItems.reduce(
    (total, item) => total + getPrice(item) * getQuantity(item),
    0
  );

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="sea-page min-h-screen px-4 py-8 text-[#06243d] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-end justify-between gap-4">
          <h1 className="font-serif text-4xl sm:text-5xl">Your bag</h1>
          <Link
            href="/collection"
            className="shrink-0 rounded-full border border-black/20 px-5 py-2 text-sm transition hover:bg-[#c5e3f5]"
          >
            Continue shopping
          </Link>
        </div>

        {!loaded ? (
          <p className="mt-12 text-[#2f5270]">Loading your bag...</p>
        ) : uniqueItems.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-black/10 bg-[#e8f4fc] p-10 text-center">
            <p className="text-lg">Your bag is empty.</p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-[#072a4a] px-6 py-3 text-sm text-white"
            >
              Browse collections
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
            <section className="space-y-4">
              {uniqueItems.map((item) => (
                <article
                  key={getBagItemKey(item)}
                  className="flex gap-4 rounded-2xl border border-black/10 bg-[#e8f4fc] p-4"
                >
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-28 w-28 rounded-xl object-cover"
                    />
                  )}

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-[#3a5d78]">
                        {item.category || "MARS & CO."}
                      </p>
                      <h2 className="mt-1 text-lg font-medium">{item.name}</h2>
                      <p className="mt-1 text-sm font-medium">{formatPriceGhs(getPrice(item))}</p>
                      <label className="mt-1 flex items-center gap-2 text-sm">
                        Size:
                        <select
                          value={item.size || ""}
                          onChange={(e) => changeSize(item, e.target.value)}
                          aria-label={"Size for " + item.name}
                          className="rounded-full border border-black/15 bg-[#e8f4fc] px-3 py-1"
                        >
                          <option value="" disabled>Choose</option>
                          {["S", "M", "L", "XL", "2XL"].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-black/15">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(item)}
                          className="h-9 w-9"
                          aria-label={`Decrease quantity of ${item.name}, size ${
                            item.size || "not selected"
                          }`}
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm">
                          {getQuantity(item)}
                        </span>
                        <button
                          type="button"
                          onClick={() => increaseQuantity(item)}
                          disabled={!isClothingSize(item.size)}
                          className="h-9 w-9"
                          aria-label={`Increase quantity of ${item.name}, size ${
                            item.size || "not selected"
                          }`}
                        >
                          +
                        </button>
                      </div>

                      <button type="button" onClick={() => saveForLater(item)} className="text-sm underline">
                        Save for later
                      </button>

                      <button
                        type="button"
                        onClick={() => removeItem(item)}
                        className="text-sm underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <aside className="h-fit rounded-2xl bg-[#072a4a] p-6 text-white">
              <h2 className="font-serif text-2xl">Order summary</h2>
              <div className="mt-6 flex justify-between border-t border-white/20 pt-5">
                <span>Subtotal</span>
                <strong>{formatPriceGhs(subtotal)}</strong>
              </div>
              <p className="mt-3 text-xs text-white/65">
                Delivery and payment charges will be shown at checkout. Paystack settles in GHS.
              </p>
              <Link
  href="/checkout"
  className="mt-6 block w-full rounded-full bg-[#e8f4fc] px-5 py-3 text-center text-sm font-medium text-[#072a4a]"
>
  Proceed to checkout
</Link>
              
            </aside>
          </div>
        )}
        {loaded && (
          <label className="mt-8 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              onChange={(event) => saveConsent({ ...readConsent(), abandonedCart: event.target.checked })}
            />
            Remind me if I leave items in my bag
          </label>
        )}

        {loaded && savedItems.length > 0 && (
          <section className="mt-10">
            <h2 className="font-serif text-2xl">Saved for later</h2>
            <ul className="mt-4 space-y-3">
              {savedItems.map((item) => (
                <li key={getBagItemKey(item)} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#e8f4fc] p-4 text-sm">
                  <span>
                    {item.name} (size {item.size || "not selected"}) — {formatPriceGhs(getPrice(item))}
                  </span>
                  <span className="flex gap-4">
                    <button type="button" onClick={() => moveToBag(item)} className="underline">
                      Move to bag
                    </button>
                    <button
                      type="button"
                      onClick={() => storeSaved(saved.filter((i) => getBagItemKey(i) !== getBagItemKey(item)))}
                      className="underline"
                    >
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

      </div>
      </main>
      <StorefrontFooter />
    </>
  );
}