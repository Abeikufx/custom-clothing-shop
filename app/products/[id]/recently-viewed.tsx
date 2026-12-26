"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isUuid } from "@/lib/ids";
import { DisplayPrice } from "@/app/components/display-price";

type Item = { id: string; name: string; price: number; image_url: string | null };
const KEY = "mars-recently-viewed";

export function RecentlyViewed() {
  const id = usePathname().split("/").pop() ?? "";
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let active = true;

    async function load() {
      let saved: string[] = [];
      try {
        const stored = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
        if (Array.isArray(stored)) saved = stored.filter((s) => typeof s === "string" && isUuid(s));
        if (isUuid(id)) {
          window.localStorage.setItem(KEY, JSON.stringify([id, ...saved.filter((s) => s !== id)].slice(0, 5)));
        }
      } catch {}

      const others = saved.filter((s) => s !== id && isUuid(s)).slice(0, 4);
      if (!isUuid(id) || !others.length) return setItems([]);

      const { data } = await supabase
        .from("products")
        .select("id, name, price, image_url")
        .in("id", others)
        .eq("is_active", true);
      if (active) {
        setItems(others.flatMap((o) => (data ?? []).filter((p) => p.id === o)));
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (!items.length) return null;

  return (
    <section className="px-6 pb-24 pt-10 text-[#06243d]">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-serif text-2xl">Recently viewed</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {items.map((item) => (
            <Link key={item.id} href={`/products/${item.id}`} className="rounded-2xl bg-[#e8f4fc] p-3 shadow-sm">
              <img src={item.image_url || "/dress.svg"} alt={item.name} className="h-40 w-full rounded-xl object-cover" />
              <p className="mt-2 text-sm">{item.name}</p>
              <p className="text-sm font-medium"><DisplayPrice amount={Number(item.price)} /></p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
