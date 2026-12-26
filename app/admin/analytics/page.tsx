"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { downloadCsv, toCsv } from "@/lib/csv";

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
  const [funnel, setFunnel] = useState({ product_view: 0, add_to_cart: 0, checkout_start: 0, order_paid: 0 });
  const [campaigns, setCampaigns] = useState<Array<[string, number]>>([]);
  const [cogs, setCogs] = useState({ blank: 40, print: 18, packaging: 6, price: 120 });
  const [ab, setAb] = useState({ a: 0, b: 0, aConv: 0, bConv: 0 });
  const [clv, setClv] = useState<{ by_tier?: Array<{ tier: string; customers: number; revenue: number }>; by_source?: Array<{ source: string; customers: number; revenue: number }> }>({});
  const [quarter, setQuarter] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [orderResult, profileResult, funnelResult, attributed] = await Promise.all([
        supabase.from("orders").select("id, user_id, total, payment_status, payment_method, created_at, customer_name, utm_campaign, referral_code, order_items(product_name, quantity, unit_price)").order("created_at", { ascending: false }),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
        supabase.from("funnel_events").select("event_name"),
        supabase.from("orders").select("utm_campaign, referral_code, total, payment_status"),
      ]);
      if (!active) return;
      setOrders((orderResult.data ?? []) as Order[]);
      setCustomers(profileResult.count ?? 0);
      const counts = { product_view: 0, add_to_cart: 0, checkout_start: 0, order_paid: 0 };
      for (const row of funnelResult.data ?? []) {
        const key = row.event_name as keyof typeof counts;
        if (key in counts) counts[key] += 1;
      }
      setFunnel(counts);
      const campaignTotals = new Map<string, number>();
      for (const order of attributed.data ?? []) {
        if (order.payment_status !== "paid") continue;
        const key = order.utm_campaign || order.referral_code;
        if (!key) continue;
        campaignTotals.set(key, (campaignTotals.get(key) ?? 0) + Number(order.total));
      }
      setCampaigns([...campaignTotals.entries()].sort((a, b) => b[1] - a[1]));
      const assignments = await supabase.from("ab_assignments").select("variant, converted");
      const abCounts = { a: 0, b: 0, aConv: 0, bConv: 0 };
      for (const row of assignments.data ?? []) {
        if (row.variant === "B") {
          abCounts.b += 1;
          if (row.converted) abCounts.bConv += 1;
        } else {
          abCounts.a += 1;
          if (row.converted) abCounts.aConv += 1;
        }
      }
      setAb(abCounts);
      const clvResult = await supabase.rpc("clv_breakdown");
      if (clvResult.data && typeof clvResult.data === "object") setClv(clvResult.data as typeof clv);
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
  const cogsTotal = cogs.blank + cogs.print + cogs.packaging;
  const margin = cogs.price ? Math.round(((cogs.price - cogsTotal) / cogs.price) * 100) : 0;
  const funnelMax = Math.max(1, funnel.product_view, funnel.add_to_cart, funnel.checkout_start, funnel.order_paid);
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
        <section className="mt-6 rounded-2xl bg-white p-5">
          <h2 className="font-serif text-2xl">View → Bag → Checkout → Paid</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            {[
              ["Views", funnel.product_view],
              ["Bag", funnel.add_to_cart],
              ["Checkout", funnel.checkout_start],
              ["Paid", funnel.order_paid],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">{label}</p>
                <div className="mt-2 h-24 rounded-xl bg-[#e8f4fc] p-2">
                  <div className="rounded-lg bg-[#0d5ea8]" style={{ height: `${(Number(value) / funnelMax) * 100}%` }} />
                </div>
                <p className="mt-2 font-serif text-2xl">{value}</p>
              </div>
            ))}
          </div>
        </section>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl bg-[#e8f4fc] p-5">
            <h2 className="font-serif text-2xl">Campaign and ambassador ROI</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {campaigns.map(([name, total]) => <li key={name}>{name} · {formatPriceGhs(total)}</li>)}
              {campaigns.length === 0 && <li>No attributed paid orders yet.</li>}
            </ul>
          </section>
          <section className="rounded-2xl bg-[#e8f4fc] p-5">
            <h2 className="font-serif text-2xl">COGS and margin</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <label>Blank<input type="number" value={cogs.blank} onChange={(event) => setCogs({ ...cogs, blank: Number(event.target.value) })} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
              <label>Print<input type="number" value={cogs.print} onChange={(event) => setCogs({ ...cogs, print: Number(event.target.value) })} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
              <label>Packaging<input type="number" value={cogs.packaging} onChange={(event) => setCogs({ ...cogs, packaging: Number(event.target.value) })} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
              <label>Price<input type="number" value={cogs.price} onChange={(event) => setCogs({ ...cogs, price: Number(event.target.value) })} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
            </div>
            <p className="mt-3 text-sm">COGS {formatPriceGhs(cogsTotal)} · Margin {margin}%</p>
          </section>
        </div>
        <section className="mt-6 rounded-2xl bg-white p-5">
          <h2 className="font-serif text-2xl">Hero CTA experiment</h2>
          <p className="mt-2 text-sm">Variant A: {ab.a} visitors · {ab.a ? Math.round((ab.aConv / ab.a) * 100) : 0}% conversion</p>
          <p className="text-sm">Variant B: {ab.b} visitors · {ab.b ? Math.round((ab.bConv / ab.b) * 100) : 0}% conversion</p>
        </section>
        <section className="mt-6 rounded-2xl bg-[#e8f4fc] p-5">
          <h2 className="font-serif text-2xl">Customer lifetime value</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {(clv.by_tier ?? []).map((row) => <li key={row.tier}>{row.tier}: {row.customers} customers · {formatPriceGhs(Number(row.revenue))}</li>)}
            {(clv.by_source ?? []).map((row) => <li key={row.source}>{row.source}: {row.customers} customers · {formatPriceGhs(Number(row.revenue))}</li>)}
          </ul>
        </section>
        <section className="mt-6 rounded-2xl bg-white p-5">
          <h2 className="font-serif text-2xl">Quarterly executive report</h2>
          <button
            type="button"
            className="mt-3 rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
            onClick={() => {
              const now = new Date();
              const q = Math.floor(now.getMonth() / 3) + 1;
              void supabase.rpc("quarterly_store_report", { p_year: now.getFullYear(), p_quarter: q }).then(({ data }) => {
                setQuarter((data as Record<string, unknown>) ?? null);
              });
            }}
          >
            Load this quarter
          </button>
          {quarter && (
            <div className="mt-3 text-sm">
              {Object.entries(quarter).map(([key, value]) => <p key={key}>{key}: {String(value)}</p>)}
              <button
                type="button"
                className="mt-3 underline"
                onClick={() => downloadCsv("mars-quarterly-report.csv", toCsv([quarter as Record<string, string | number>]))}
              >
                Export CSV
              </button>
              <button type="button" className="ml-3 underline" onClick={() => window.print()}>Print</button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
