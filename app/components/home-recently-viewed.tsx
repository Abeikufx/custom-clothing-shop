"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DisplayPrice } from "@/app/components/display-price";
import {
  readRecentlyViewedIds,
  subscribeRecentlyViewed,
} from "@/lib/recently-viewed";

type Item = { id: string; name: string; price: number; image_url: string | null };

export function HomeRecentlyViewed() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    const active = { current: true };

    async function load() {
      const ids = readRecentlyViewedIds().slice(0, 4);
      if (!ids.length) {
        if (active.current) setItems([]);
        return;
      }
      const { data } = await supabase
        .from("products")
        .select("id, name, price, image_url")
        .in("id", ids)
        .eq("is_active", true);
      if (active.current) {
        setItems(ids.flatMap((id) => (data ?? []).filter((product) => product.id === id)));
      }
    }

    void load();
    const unsubscribe = subscribeRecentlyViewed(() => {
      void load();
    });
    return () => {
      active.current = false;
      unsubscribe();
    };
  }, []);

  if (!items.length) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h2 className="font-serif text-2xl text-[#062033]">Recently viewed</h2>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((item) => (
          <Link key={item.id} href={`/products/${item.id}`} className="rounded-2xl bg-white p-3 shadow-sm">
            <img src={item.image_url || "/dress.svg"} alt={item.name} className="h-40 w-full rounded-xl object-cover" />
            <p className="mt-2 text-sm">{item.name}</p>
            <p className="text-sm font-medium"><DisplayPrice amount={Number(item.price)} /></p>
          </Link>
        ))}
      </div>
    </section>
  );
}
