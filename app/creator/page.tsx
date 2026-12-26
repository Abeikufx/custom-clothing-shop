"use client";

import { useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";

export default function CreatorPortalPage() {
  const [sales, setSales] = useState(0);
  const [topItems, setTopItems] = useState<Array<[string, number]>>([]);
  const [regions, setRegions] = useState<Array<[string, number]>>([]);
  const [fans, setFans] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setMessage("Sign in to open the creator portal.");
        return;
      }
      const royalties = await supabase.from("artist_royalties").select("gross_amount, product_id, order_id");
      const orders = await supabase.from("orders").select("id, region, payment_status").eq("payment_status", "paid");
      const photos = await supabase.from("community_photos").select("id", { count: "exact", head: true }).eq("status", "approved");
      if (!active) return;
      const rows = royalties.data ?? [];
      setSales(rows.reduce((sum, row) => sum + Number(row.gross_amount || 0), 0));
      const itemCounts = new Map<string, number>();
      for (const row of rows) itemCounts.set(row.product_id || "Merch", (itemCounts.get(row.product_id || "Merch") ?? 0) + 1);
      setTopItems([...itemCounts.entries()].slice(0, 5));
      const regionCounts = new Map<string, number>();
      for (const order of orders.data ?? []) {
        const key = order.region || "Greater Accra";
        regionCounts.set(key, (regionCounts.get(key) ?? 0) + 1);
      }
      setRegions([...regionCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5));
      setFans(photos.count ?? 0);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-10 text-[#06243d]">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Creator portal</p>
          <h1 className="mt-2 font-serif text-4xl">Merch analytics</h1>
          {message && <p className="mt-3 text-sm">{message}</p>}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl bg-[#e8f4fc] p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">Merch sales</p>
              <p className="mt-2 font-serif text-3xl">{formatPriceGhs(sales)}</p>
            </article>
            <article className="rounded-2xl bg-[#e8f4fc] p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">Fan engagement</p>
              <p className="mt-2 font-serif text-3xl">{fans} approved looks</p>
            </article>
          </div>
          <section className="mt-6 rounded-2xl bg-white p-5">
            <h2 className="font-serif text-2xl">Top items</h2>
            <ul className="mt-3 space-y-1 text-sm">{topItems.map(([name, count]) => <li key={name}>{name} · {count}</li>)}</ul>
          </section>
          <section className="mt-6 rounded-2xl bg-white p-5">
            <h2 className="font-serif text-2xl">Top Ghana regions</h2>
            <ul className="mt-3 space-y-1 text-sm">{regions.map(([name, count]) => <li key={name}>{name} · {count}</li>)}</ul>
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
