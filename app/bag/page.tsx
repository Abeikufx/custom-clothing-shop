"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type BagItem = {
  productId?: string;
  name: string;
  category?: string;
  price?: string;
  image?: string;
};
export default function BagPage() {
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("adwoa-bag");

      if (saved) {
        const savedItems: unknown = JSON.parse(saved);
        if (Array.isArray(savedItems)) {
          setBagItems(savedItems);
        }
      }
    } catch (error) {
      console.error("Could not load the saved bag:", error);
    } finally {
      setLoaded(true);
    }
  }, []);

  function saveBag(updatedItems: BagItem[]) {
    localStorage.setItem("adwoa-bag", JSON.stringify(updatedItems));
    setBagItems(updatedItems);
  }

  function getQuantity(name: string) {
    return bagItems.filter((item) => item.name === name).length;
  }

  function getPrice(item: BagItem) {
    const amount = item.price?.match(/[\d,.]+/)?.[0].replace(/,/g, "");
    return Number(amount || 0);
  }

  function increaseQuantity(item: BagItem) {
    saveBag([...bagItems, item]);
  }

  function decreaseQuantity(name: string) {
    const index = bagItems.findIndex((item) => item.name === name);
    if (index === -1) return;

    saveBag(bagItems.filter((_, itemIndex) => itemIndex !== index));
  }

  function removeItem(name: string) {
    saveBag(bagItems.filter((item) => item.name !== name));
  }

  const uniqueItems = bagItems.filter(
    (item, index, items) =>
      items.findIndex((other) => other.name === item.name) === index
  );

  const subtotal = uniqueItems.reduce(
    (total, item) => total + getPrice(item) * getQuantity(item.name),
    0
  );

  return (
    <main className="min-h-screen bg-[#f5f1e8] px-6 py-8 text-[#1c1917] sm:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between border-b border-black/10 pb-6">
          <Link
            href="/"
            className="font-serif text-2xl font-semibold"
            aria-label="Return to the homepage"
          >
            Adwoa
          </Link>

          <Link
            href="/"
            className="rounded-full border border-black/20 px-5 py-2 text-sm"
          >
            Continue shopping
          </Link>
        </header>

        <h1 className="mt-10 font-serif text-4xl sm:text-5xl">Your bag</h1>

        {!loaded ? (
          <p className="mt-12 text-stone-600">Loading your bag...</p>
        ) : uniqueItems.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-black/10 bg-white p-10 text-center">
            <p className="text-lg">Your bag is empty.</p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-[#1c1917] px-6 py-3 text-sm text-white"
            >
              Browse collections
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
            <section className="space-y-4">
              {uniqueItems.map((item) => (
                <article
                  key={item.name}
                  className="flex gap-4 rounded-2xl border border-black/10 bg-white p-4"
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
                      <p className="text-xs uppercase tracking-[0.18em] text-stone-500">
                        {item.category || "Adwoa Atelier"}
                      </p>
                      <h2 className="mt-1 text-lg font-medium">{item.name}</h2>
                      <p className="mt-1 text-sm">{item.price}</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-black/15">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(item.name)}
                          className="h-9 w-9"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm">
                          {getQuantity(item.name)}
                        </span>
                        <button
                          type="button"
                          onClick={() => increaseQuantity(item)}
                          className="h-9 w-9"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.name)}
                        className="text-sm underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <aside className="h-fit rounded-2xl bg-[#1c1917] p-6 text-white">
              <h2 className="font-serif text-2xl">Order summary</h2>
              <div className="mt-6 flex justify-between border-t border-white/20 pt-5">
                <span>Subtotal</span>
                <strong>GHS {subtotal.toFixed(2)}</strong>
              </div>
              <p className="mt-3 text-xs text-white/65">
                Delivery and payment charges will be shown at checkout.
              </p>
              <Link
  href="/checkout"
  className="mt-6 block w-full rounded-full bg-white px-5 py-3 text-center text-sm font-medium text-[#1c1917]"
>
  Proceed to checkout
</Link>
              
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}