"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ReorderButton } from "../../reorder-button";
import { formatPriceGhs } from "@/lib/format-price";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { InvoicePrint } from "@/app/components/invoice-print";
import { Wave3OrderExtras } from "./wave3-order-extras";

type Item = { product_id: string | null; product_name: string; unit_price: number; quantity: number; size?: string | null };
type Order = {
  id: string; status: string; payment_status: string; total: number; created_at: string;
  delivery_fee?: number; discount_amount?: number; discount_code?: string | null;
  delivery_carrier?: string | null; tracking_number?: string | null;
  customer_name: string | null; phone: string | null; address: string | null; city: string | null; region: string | null;
  delivery_notes: string | null; order_items: Item[];
  rider_name?: string | null; rider_phone?: string | null; rider_eta_start?: string | null; rider_eta_end?: string | null;
  fulfilment_method?: string | null; split_shipment?: boolean | null;
  delivery_slot_date?: string | null; delivery_slot_window?: string | null;
  delivery_proof_url?: string | null;
};

const STEPS = ["pending", "processing", "ready", "shipped", "delivered"];
const card = "rounded-2xl bg-[#e8f4fc] p-5 shadow-sm";
const money = (n: number) => formatPriceGhs(Number(n));

export function OrderDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/account");
      const { data } = await supabase.from("orders").select("*, order_items(*)").eq("id", id).eq("user_id", user.id).maybeSingle();
      const found = data as unknown as Order | null;
      const ids = (found?.order_items ?? []).map((i) => i.product_id).filter((x): x is string => Boolean(x));
      const { data: products } = await supabase.from("products").select("id, image_url").in("id", ids);
      if (!active) return;
      setImages(Object.fromEntries((products ?? []).map((p) => [p.id, p.image_url])));
      setOrder(found);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [id, router]);

  async function pay() {
    setPaying(true);
    setMessage("");
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: id }),
      });
      const result = await res.json();
      if (!res.ok || !result.authorizationUrl) throw new Error(result.error || "Could not start payment.");
      window.location.assign(result.authorizationUrl);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not start payment.");
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <>
        <StorefrontHeader showSearch={false} />
        <main className="sea-page min-h-screen p-8 text-[#06243d]">Loading order...</main>
        <StorefrontFooter />
      </>
    );
  }
  if (!order) {
    return (
      <>
        <StorefrontHeader showSearch={false} />
        <main className="sea-page min-h-screen p-8 text-[#06243d]">
          <p>Order not found.</p>
          <Link href="/dashboard" className="underline">Back to your account</Link>
        </main>
        <StorefrontFooter />
      </>
    );
  }

  const step = STEPS.indexOf(order.status);
  const subtotal = order.order_items.reduce((t, i) => t + Number(i.unit_price) * i.quantity, 0);
  const help = "https://wa.me/233533611142?text=" + encodeURIComponent("Hello, I need help with order " + order.id);

  return (
    <>
    <StorefrontHeader showSearch={false} />
    <main className="sea-page min-h-screen px-5 py-8 text-[#06243d]">
      <div className="mx-auto max-w-2xl space-y-4">
        <Link href="/dashboard" className="text-sm underline">&larr; Back to your account</Link>
        <h1 className="font-serif text-4xl">Order details</h1>
        <p className="break-all text-xs text-[#3a5d78]">{order.id} &middot; {new Date(order.created_at).toLocaleString()}</p>

        <section className={card}>
          <p className="font-medium capitalize">{order.status} &middot; Payment {order.payment_status}</p>
          {order.status !== "cancelled" && (
            <ol className="mt-4 space-y-2">
              {STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-3 text-sm capitalize">
                  <span className={"flex h-7 w-7 items-center justify-center rounded-full text-xs " + (i <= step ? "bg-[#0d5ea8] text-white" : "bg-[#c5e3f5]")}>{i + 1}</span>
                  <span className={i === step ? "font-semibold" : "text-[#3a5d78]"}>{s}</span>
                </li>
              ))}
            </ol>
          )}
          {order.tracking_number && <p className="mt-3 text-sm">Tracking: {order.delivery_carrier} {order.tracking_number}</p>}
          {order.rider_name && (
            <div className="mt-4 rounded-2xl bg-white p-4 text-sm">
              <p className="font-medium">Live rider</p>
              <p>{order.rider_name}{order.rider_phone ? ` · ${order.rider_phone}` : ""}</p>
              {(order.rider_eta_start || order.rider_eta_end) && (
                <p className="mt-1 text-[#3a5d78]">
                  ETA {order.rider_eta_start ? new Date(order.rider_eta_start).toLocaleString() : "soon"}
                  {order.rider_eta_end ? ` – ${new Date(order.rider_eta_end).toLocaleString()}` : ""}
                </p>
              )}
            </div>
          )}
          {order.fulfilment_method === "pickup" && (
            <p className="mt-3 text-sm">Studio self-pickup · GHS 0</p>
          )}
          {order.split_shipment && (
            <p className="mt-3 text-sm">This order ships in two tracks: ready-to-wear and custom.</p>
          )}
          {order.delivery_slot_date && (
            <p className="mt-2 text-sm">Preferred slot: {order.delivery_slot_date} · {order.delivery_slot_window}</p>
          )}
          {order.status === "pending" && order.payment_status !== "paid" && (
            <button type="button" onClick={() => void pay()} disabled={paying} className="mt-4 rounded-full bg-[#0d5ea8] px-6 py-3 text-sm text-white disabled:opacity-60">
              {paying ? "Starting payment..." : "Pay now"}
            </button>
          )}
          {message && <p className="mt-3 text-sm text-red-700">{message}</p>}
        </section>

        <section className={card}>
          {order.order_items.map((i, n) => (
            <div key={n} className="flex items-center gap-3 border-b border-black/5 py-3 text-sm">
              <img src={images[i.product_id ?? ""] || "/dress.svg"} alt={i.product_name} className="h-16 w-16 rounded-xl object-cover" />
              <span className="flex-1">{i.quantity} &times; {i.product_name}{i.size ? " (" + i.size + ")" : ""}</span>
              <span>{money(Number(i.unit_price) * i.quantity)}</span>
            </div>
          ))}
          <div className="mt-3 space-y-1 text-sm">
            <p className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></p>
            {Number(order.discount_amount) > 0 && <p className="flex justify-between"><span>Discount {order.discount_code}</span><span>- {money(Number(order.discount_amount))}</span></p>}
            <p className="flex justify-between"><span>Delivery</span><span>{money(Number(order.delivery_fee ?? 0))}</span></p>
            <p className="flex justify-between font-semibold"><span>Total</span><span>{money(order.total)}</span></p>
          </div>
        </section>

        <section className={card + " text-sm"}>
          <h2 className="font-serif text-xl">Delivery</h2>
          <p className="mt-2">{order.customer_name}</p>
          <p>{order.phone}</p>
          <p>{[order.address, order.city, order.region].filter(Boolean).join(", ")}</p>
          <p className="mt-2 whitespace-pre-line">{order.delivery_notes}</p>
        </section>

        <Wave3OrderExtras
          orderId={order.id}
          status={order.status}
          items={order.order_items}
          proofUrl={order.delivery_proof_url}
        />
        <InvoicePrint
          orderId={order.id}
          createdAt={order.created_at}
          customerName={order.customer_name}
          phone={order.phone}
          address={[order.address, order.city, order.region].filter(Boolean).join(", ")}
          items={order.order_items}
          total={Number(order.total)}
          deliveryFee={order.delivery_fee}
          paymentStatus={order.payment_status}
        />
        <ReorderButton order={order} />
        <a href={help} target="_blank" rel="noreferrer" className="inline-block rounded-full border border-black/20 px-5 py-2.5 text-sm">Get help on WhatsApp</a>
      </div>
    </main>
    <StorefrontFooter />
    </>
  );
}
