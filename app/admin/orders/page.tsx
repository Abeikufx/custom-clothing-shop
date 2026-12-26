"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { shippingMessage, SHIPPING_MILESTONES } from "@/lib/shipping";
import { logAdminAction } from "@/lib/audit";
import { downloadCsv, toCsv } from "@/lib/csv";

type OrderItem = {
  product_name: string;
  unit_price: number;
  quantity: number;
  size: string | null;
};

type Order = {
  id: string;
  status: string;
  payment_status: "pending" | "paid" | "failed";
  payment_reference: string | null;
  payment_method?: string | null;
  total: number;
  created_at: string;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  delivery_notes: string | null;
  user_id?: string | null;
  delivery_proof_url?: string | null;
  order_items: OrderItem[];
};

const statuses = [
  "pending",
  "processing",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
];
const fulfillmentStatuses = ["processing", "ready", "shipped", "delivered"];

function canSelectOrderStatus(order: Order, status: string) {
  if (status === order.status) return true;

  const hasActivePayment =
    order.payment_status === "pending" && Boolean(order.payment_reference);
  if (status === "cancelled" && hasActivePayment) return false;
  if (order.payment_status !== "paid" && fulfillmentStatuses.includes(status)) {
    return false;
  }

  return true;
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !user) {
        router.replace("/account");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (cancelled) return;

      if (profileError || !["admin", "owner", "super_admin", "manager", "fulfilment", "support"].includes(profile?.role ?? "")) {
        router.replace("/dashboard");
        return;
      }

      await loadOrderList();
    }

    async function loadOrderList() {
      const { data, error: ordersError } = await supabase
        .from("orders")
        .select(
          "id, status, payment_status, payment_reference, payment_method, total, created_at, customer_name, phone, address, city, region, delivery_notes, user_id, delivery_proof_url, order_items(product_name, unit_price, quantity, size)"
        )
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (ordersError && /payment_method/i.test(ordersError.message)) {
        const fallback = await supabase
          .from("orders")
          .select(
            "id, status, payment_status, payment_reference, total, created_at, customer_name, phone, address, city, region, delivery_notes, order_items(product_name, unit_price, quantity, size)"
          )
          .order("created_at", { ascending: false });
        if (fallback.error) setError(fallback.error.message);
        else setOrders((fallback.data ?? []) as Order[]);
      } else if (ordersError && /delivery_proof_url|user_id/i.test(ordersError.message)) {
        const fallback = await supabase
          .from("orders")
          .select(
            "id, status, payment_status, payment_reference, payment_method, total, created_at, customer_name, phone, address, city, region, delivery_notes, order_items(product_name, unit_price, quantity, size)"
          )
          .order("created_at", { ascending: false });
        if (fallback.error) setError(fallback.error.message);
        else setOrders((fallback.data ?? []) as Order[]);
      } else if (ordersError) {
        setError(ordersError.message);
      } else {
        setOrders((data ?? []) as Order[]);
      }

      setLoading(false);
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function updateStatus(orderId: string, status: string) {
    setSavingId(orderId);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);

    if (updateError) {
      setError(updateError.message);
      setSavingId("");
      return;
    }

    setOrders((current) =>
      current.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );

    await logAdminAction("update_order_status", "orders", orderId, { status });
    setNotice("Order status updated.");
    setSavingId("");
  }

  async function assignRider(order: Order, form: HTMLFormElement) {
    const data = new FormData(form);
    const riderName = String(data.get("riderName") || "").trim();
    const riderPhone = String(data.get("riderPhone") || "").trim();
    const etaStart = String(data.get("etaStart") || "");
    const etaEnd = String(data.get("etaEnd") || "");
    const { error: riderError } = await supabase.from("orders").update({
      rider_name: riderName,
      rider_phone: riderPhone,
      rider_eta_start: etaStart || null,
      rider_eta_end: etaEnd || null,
    }).eq("id", order.id);
    if (riderError) {
      setError(riderError.message);
      return;
    }
    await logAdminAction("assign_rider", "orders", order.id, { riderName });
    setNotice("Rider assigned.");
  }

  async function sendShippingUpdate(order: Order, milestone: string) {
    const message = shippingMessage({
      customerName: order.customer_name,
      orderId: order.id,
      milestone,
    });
    await supabase.from("shipping_update_events").insert({
      order_id: order.id,
      milestone,
      message,
      sent_via: "whatsapp",
    });
    await logAdminAction("shipping_update", "orders", order.id, { milestone });
    window.open(
      `https://wa.me/${(order.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener"
    );
  }

  async function queueSms(order: Order, milestone: string) {
    const message = shippingMessage({
      customerName: order.customer_name,
      orderId: order.id,
      milestone,
    });
    await supabase.from("sms_notification_queue").insert({
      order_id: order.id,
      phone: order.phone || "",
      message,
      status: "queued",
    });
    await logAdminAction("sms_fallback", "orders", order.id, { milestone });
    setNotice("SMS fallback queued.");
  }

  async function saveProof(order: Order, url: string) {
    const { error } = await supabase.from("orders").update({ delivery_proof_url: url }).eq("id", order.id);
    setNotice(error ? "Could not save delivery proof." : "Delivery proof saved.");
  }

  async function issueCredit(order: Order) {
    if (!order.user_id) {
      setError("Store credit needs a signed-in customer.");
      return;
    }
    const { error } = await supabase.rpc("issue_store_credit", {
      p_user_id: order.user_id,
      p_amount: Number(order.total),
      p_reason: "Instant store credit refund",
      p_order_id: order.id,
    });
    setNotice(error ? error.message : "Store credit issued.");
  }

  async function approveBankTransfer(orderId: string) {
    setSavingId(orderId);
    const { error } = await supabase.rpc("approve_bank_transfer", { p_order_id: orderId });
    if (error) {
      setError("Could not approve that bank transfer. Apply the Stage 3 migration.");
    } else {
      setNotice("Bank transfer marked paid after admin verification.");
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId ? { ...order, payment_status: "paid" } : order
        )
      );
    }
    setSavingId("");
  }

  if (loading) {
    return (
      <main className="sea-page min-h-screen bg-[#d7eefb] p-8 text-[#06243d]">
        Loading orders...
      </main>
    );
  }

  return (
    <main className="sea-page min-h-screen bg-[#d7eefb] px-6 py-8 text-[#06243d] sm:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
          <div>
            <Link
              href="/admin"
              className="text-sm underline underline-offset-4"
            >
              Back to admin dashboard
            </Link>
            <h1 className="mt-3 font-serif text-4xl">Orders</h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  "mars-orders.csv",
                  toCsv(
                    orders.map((order) => ({
                      id: order.id,
                      status: order.status,
                      payment_status: order.payment_status,
                      payment_method: order.payment_method ?? "",
                      total: order.total,
                      customer_name: order.customer_name ?? "",
                      phone: order.phone ?? "",
                      created_at: order.created_at,
                    }))
                  )
                )
              }
              className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
            >
              Export orders CSV
            </button>
            <Link href="/admin/products" className="text-sm underline underline-offset-4">
              Manage products
            </Link>
          </div>
        </header>

        {error && (
          <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {notice && (
          <p className="mt-6 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {notice}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-full border px-4 py-2 text-sm">
            <option value="all">All statuses</option>
            {statuses.map((status) => <option key={status}>{status}</option>)}
          </select>
          <select value={methodFilter} onChange={(event) => setMethodFilter(event.target.value)} className="rounded-full border px-4 py-2 text-sm">
            <option value="all">All payment methods</option>
            <option value="paystack">Paystack</option>
            <option value="bank_transfer">Bank transfer</option>
          </select>
        </div>

        {orders.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-[#e8f4fc] p-6 text-sm text-[#2f5270]">
            No orders have been placed yet.
          </p>
        ) : (
          <section className="mt-8 space-y-5">
            {orders
              .filter((order) => statusFilter === "all" || order.status === statusFilter)
              .filter((order) => methodFilter === "all" || (order.payment_method || "paystack") === methodFilter)
              .map((order) => (
              <article
                key={order.id}
                className="rounded-2xl bg-[#e8f4fc] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">
                      Order
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-[#2f5270]">
                      {order.id}
                    </p>
                    <p className="mt-2 text-xs text-[#3a5d78]">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                    <p className="mt-2 text-xs text-[#3a5d78]">
                      Payment: <span className="capitalize">{order.payment_status}</span>
                      {order.payment_method ? ` · ${order.payment_method}` : ""}
                    </p>
                    {order.payment_method === "bank_transfer" && order.payment_status !== "paid" && (
                      <button
                        type="button"
                        onClick={() => void approveBankTransfer(order.id)}
                        className="mt-3 rounded-full bg-[#0d5ea8] px-4 py-2 text-xs text-white"
                      >
                        Approve bank transfer
                      </button>
                    )}
                  </div>

                  <div className="min-w-44">
                    <label className="block text-xs text-[#3a5d78]">
                      Order status
                      <select
                        value={order.status}
                        disabled={savingId === order.id}
                        onChange={(event) =>
                          void updateStatus(order.id, event.target.value)
                        }
                        className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-3 py-2 text-sm capitalize text-[#06243d]"
                      >
                        {statuses
                          .filter((status) => canSelectOrderStatus(order, status))
                          .map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                          ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="mt-5 grid gap-5 lg:grid-cols-2">
                  <div className="rounded-xl bg-[#d7eefb] p-4 text-sm">
                    <p className="font-medium">Delivery details</p>
                    <p className="mt-2">
                      {order.customer_name || "Name not provided"}
                    </p>
                    <p>{order.phone || "Phone not provided"}</p>
                    <p>{order.address || "Address not provided"}</p>
                    <p>
                      {[order.city, order.region].filter(Boolean).join(", ") ||
                        "Location not provided"}
                    </p>
                    {order.delivery_notes && (
                      <p className="mt-2 text-[#2f5270]">
                        Notes: {order.delivery_notes}
                      </p>
                    )}
                    <form
                      className="mt-3 grid gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void assignRider(order, event.currentTarget);
                      }}
                    >
                      <input name="riderName" placeholder="Rider name" className="rounded-xl border px-3 py-2 text-sm" />
                      <input name="riderPhone" placeholder="Rider phone" className="rounded-xl border px-3 py-2 text-sm" />
                      <input name="etaStart" type="datetime-local" className="rounded-xl border px-3 py-2 text-sm" />
                      <input name="etaEnd" type="datetime-local" className="rounded-xl border px-3 py-2 text-sm" />
                      <button type="submit" className="rounded-full bg-[#0d5ea8] px-4 py-2 text-xs text-white">Assign Accra rider</button>
                    </form>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {SHIPPING_MILESTONES.map((milestone) => (
                        <button
                          key={milestone.id}
                          type="button"
                          onClick={() => void sendShippingUpdate(order, milestone.id)}
                          className="rounded-full border px-3 py-1 text-xs"
                        >
                          WhatsApp {milestone.label}
                        </button>
                      ))}
                      {SHIPPING_MILESTONES.map((milestone) => (
                        <button
                          key={`sms-${milestone.id}`}
                          type="button"
                          onClick={() => void queueSms(order, milestone.id)}
                          className="rounded-full border px-3 py-1 text-xs"
                        >
                          SMS {milestone.label}
                        </button>
                      ))}
                    </div>
                    <label className="mt-3 block text-xs">
                      Delivery proof photo URL
                      <input
                        defaultValue={order.delivery_proof_url ?? ""}
                        onBlur={(event) => void saveProof(order, event.target.value.trim())}
                        className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                      />
                    </label>
                    <button type="button" onClick={() => void issueCredit(order)} className="mt-3 rounded-full bg-[#0f6a4d] px-4 py-2 text-xs text-white">
                      Issue instant store credit
                    </button>
                  </div>

                  <div className="rounded-xl border border-black/10 p-4">
                    <p className="font-medium">Items</p>
                    <ul className="mt-3 divide-y divide-black/10">
                      {order.order_items.map((item, index) => (
                        <li
                          key={`${order.id}-${index}`}
                          className="flex justify-between gap-4 py-3 text-sm"
                        >
                          <span>
                            {item.quantity} × {item.product_name}{item.size ? ` · Size ${item.size}` : ""}
                          </span>
                          <span>
                            {formatPriceGhs(
                              Number(item.unit_price) * Number(item.quantity)
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex justify-between border-t border-black/10 pt-3 text-sm">
                      <strong>Total</strong>
                      <strong>{formatPriceGhs(Number(order.total))}</strong>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}