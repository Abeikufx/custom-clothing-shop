"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";

type Order = {
  id: string;
  user_id: string | null;
  total: number;
  payment_status: string;
  payment_method?: string | null;
  created_at: string;
  customer_name: string | null;
  order_items: Array<{ product_name: string; quantity: number; unit_price: number }>;
};

export default function AnalyticsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      const [orderResult, profileResult] = await Promise.all([
        supabase.from("orders").select("id, user_id, total, payment_status, payment_method, created_at, customer_name, order_items(product_name, quantity, unit_price)").order("created_at", { ascending: false }),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
      ]);
      if (!active) return;
      setOrders((orderResult.data ?? []) as Order[]);
      setCustomers(profileResult.count ?? 0);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const paid = orders.filter((order) => order.payment_status === "paid");
  const revenue = paid.reduce((sum, order) => sum + Number(order.total), 0);
  const aov = paid.length ? revenue / paid.length : 0;
  const buyers = new Map<string, number>();
  for (const order of paid) {
    const key = order.user_id || order.customer_name || order.id;
    buyers.set(key, (buyers.get(key) ?? 0) + 1);
  }
  const repeat = [...buyers.values()].filter((count) => count > 1).length;
  const productTotals = new Map<string, number>();
  for (const order of paid) {
    for (const item of order.order_items ?? []) {
      productTotals.set(item.product_name, (productTotals.get(item.product_name) ?? 0) + item.quantity);
    }
  }
  const topProducts = [...productTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const methodTotals = new Map<string, number>();
  for (const order of paid) {
    const method = order.payment_method || "paystack";
    methodTotals.set(method, (methodTotals.get(method) ?? 0) + 1);
  }
  const methods = [...methodTotals.entries()];
  const trend = paid.slice(0, 8).reverse();
  const maxTrend = Math.max(1, ...trend.map((order) => Number(order.total)));

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-4xl">Analytics</h1>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Revenue", formatPriceGhs(revenue)],
            ["Orders", String(paid.length)],
            ["AOV", formatPriceGhs(aov)],
            ["Customers", String(customers)],
          ].map(([label, value]) => (
            <article key={label} className="rounded-2xl bg-[#e8f4fc] p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">{label}</p>
              <p className="mt-2 font-serif text-3xl">{value}</p>
            </article>
          ))}
        </div>
        <section className="mt-6 rounded-2xl bg-white p-5">
          <h2 className="font-serif text-2xl">Revenue trend</h2>
          <div className="mt-4 flex h-40 items-end gap-2">
            {trend.map((order) => (
              <div key={order.id} className="flex-1 rounded-t bg-[#0d5ea8]" style={{ height: `${(Number(order.total) / maxTrend) * 100}%` }} title={formatPriceGhs(Number(order.total))} />
            ))}
          </div>
        </section>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl bg-[#e8f4fc] p-5">
            <h2 className="font-serif text-2xl">Top products</h2>
            <ul className="mt-3 space-y-2 text-sm">{topProducts.map(([name, qty]) => <li key={name}>{name} · {qty}</li>)}</ul>
          </section>
          <section className="rounded-2xl bg-[#e8f4fc] p-5">
            <h2 className="font-serif text-2xl">Customers</h2>
            <p className="mt-3 text-sm">Repeat buyers: {repeat}</p>
            <p className="text-sm">New buyers: {Math.max(0, buyers.size - repeat)}</p>
            <p className="text-sm">Repeat rate: {buyers.size ? Math.round((repeat / buyers.size) * 100) : 0}%</p>
            <h3 className="mt-4 font-medium">Payment methods</h3>
            <ul className="mt-2 space-y-1 text-sm">{methods.map(([method, count]) => <li key={method}>{method}: {count}</li>)}</ul>
          </section>
        </div>
      </div>
    </main>
  );
}
