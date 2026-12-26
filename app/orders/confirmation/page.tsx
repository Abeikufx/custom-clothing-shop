"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { BANK_TRANSFER_DETAILS } from "@/lib/store-contact";
import { InvoicePrint } from "@/app/components/invoice-print";

type OrderItem = {
  product_name: string;
  quantity: number;
  unit_price: number;
  size?: string | null;
};

type Order = {
  id: string;
  status: string;
  payment_status: string;
  payment_method?: string | null;
  bank_transfer_reference?: string | null;
  total: number;
  delivery_fee?: number | null;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  delivery_notes: string | null;
  order_items?: OrderItem[];
};

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order") ?? "";
  const token = searchParams.get("token") ?? "";
  const reference = searchParams.get("reference") ?? "";
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [message, setMessage] = useState("Loading your order...");

  useEffect(() => {
    let active = true;

    async function load() {
      if (reference) {
        const verify = await fetch("/api/paystack/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference }),
        });
        const result = await verify.json();
        if (!verify.ok) {
          if (active) setMessage(result.error || "Payment could not be verified.");
        }
      }

      if (!orderId && !reference) {
        if (active) setMessage("No order was found for this confirmation.");
        return;
      }

      if (token && orderId) {
        const guest = await supabase.rpc("lookup_guest_order", {
          p_order_id: orderId,
          p_guest_token: token,
        });
        if (!active) return;
        if (guest.data?.order) {
          setOrder(guest.data.order as Order);
          setItems((guest.data.items ?? []) as OrderItem[]);
          setMessage("");
          return;
        }
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user && orderId) {
        const { data } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("id", orderId)
          .eq("user_id", user.id)
          .maybeSingle();
        if (!active) return;
        if (data) {
          setOrder(data as Order);
          setItems(((data as Order).order_items ?? []) as OrderItem[]);
          setMessage("");
          return;
        }
      }

      if (active) setMessage("We could not load this order. Track it with your order number and phone.");
    }

    void load();
    return () => {
      active = false;
    };
  }, [orderId, reference, token]);

  const paid = order?.payment_status === "paid";
  const bankPending =
    order?.payment_method === "bank_transfer" && order.payment_status !== "paid";

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen px-4 py-10">
        <section className="mx-auto max-w-2xl rounded-3xl bg-white p-6 sm:p-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">Order confirmation</p>
          <h1 className="mt-2 font-serif text-4xl">
            {order ? "Thank you" : "Confirming your order"}
          </h1>
          {message && <p className="mt-4 text-sm text-[#4d6a78]">{message}</p>}
          {order && (
            <div className="mt-6 space-y-4 text-sm">
              <p>Order number: <span className="break-all font-mono">{order.id}</span></p>
              <p>
                Payment status:{" "}
                <strong>
                  {paid
                    ? "Paid — verified by Paystack"
                    : bankPending
                      ? "Pending bank transfer verification"
                      : order.payment_status}
                </strong>
              </p>
              <p className="text-xs text-[#4d6a78]">
                Payment is confirmed only through verified server-side gateway callbacks. Screenshots are not accepted as proof of payment.
              </p>
              {bankPending && (
                <div className="rounded-2xl bg-[#eef6f9] p-4">
                  <p className="font-medium">Bank transfer instructions</p>
                  <p className="mt-2">Bank: {BANK_TRANSFER_DETAILS.bankName}</p>
                  <p>Account name: {BANK_TRANSFER_DETAILS.accountName}</p>
                  <p>Account number: {BANK_TRANSFER_DETAILS.accountNumber}</p>
                  <p className="mt-2">
                    Reference: {order.bank_transfer_reference || order.id}
                  </p>
                  <p className="mt-2 text-xs">
                    Your order stays pending until the studio confirms the transfer.
                  </p>
                </div>
              )}
              <ul className="divide-y">
                {items.map((item, index) => (
                  <li key={index} className="flex justify-between py-2">
                    <span>
                      {item.quantity} × {item.product_name}
                      {item.size ? ` (${item.size})` : ""}
                    </span>
                    <span>{formatPriceGhs(Number(item.unit_price) * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <p>
                {[order.customer_name, order.phone, order.address, order.city, order.region]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="whitespace-pre-line text-[#4d6a78]">{order.delivery_notes}</p>
              <p className="font-medium">Total {formatPriceGhs(Number(order.total))}</p>
              <InvoicePrint
                orderId={order.id}
                customerName={order.customer_name}
                phone={order.phone}
                address={[order.address, order.city, order.region].filter(Boolean).join(", ")}
                items={items}
                total={Number(order.total)}
                deliveryFee={order.delivery_fee}
                paymentStatus={order.payment_status}
              />
              <div className="flex flex-wrap gap-3">
                <Link href={`/orders/track?order=${order.id}`} className="rounded-full bg-[#0d6e8a] px-5 py-2 text-white">
                  Track order
                </Link>
                <Link href="/dashboard" className="rounded-full border px-5 py-2">Account</Link>
              </div>
            </div>
          )}
        </section>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading confirmation...</main>}>
      <ConfirmationContent />
    </Suspense>
  );
}
