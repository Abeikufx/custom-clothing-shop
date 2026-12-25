"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

export type RecentOrderItem = {
  product_name: string;
  quantity: number;
};

export type RecentOrder = {
  id: string;
  customer_name: string | null;
  status: string;
  payment_status?: "pending" | "paid" | "failed" | null;
  payment_reference?: string | null;
  order_items: RecentOrderItem[];
};

const STATUS_OPTIONS = [
  "pending",
  "processing",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const FULFILLMENT_STATUSES = new Set([
  "processing",
  "ready",
  "shipped",
  "delivered",
]);

function canSelectStatus(order: RecentOrder, nextStatus: string) {
  if (nextStatus === order.status) return true;

  const paymentStatus = order.payment_status ?? "paid";
  const hasActivePayment =
    paymentStatus === "pending" && Boolean(order.payment_reference);

  if (nextStatus === "cancelled" && hasActivePayment) return false;
  if (paymentStatus !== "paid" && FULFILLMENT_STATUSES.has(nextStatus)) {
    return false;
  }

  return true;
}

export function AdminDashboardClient({
  initialOrders,
}: {
  initialOrders: RecentOrder[];
}) {
  const [orders, setOrders] = useState<RecentOrder[]>(initialOrders);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        (order.customer_name ?? "").toLowerCase().includes(q) ||
        order.order_items.some((item) =>
          item.product_name.toLowerCase().includes(q)
        );
      return matchesStatus && matchesQuery;
    });
  }, [orders, query, statusFilter]);

  async function refreshOrders() {
    setRefreshing(true);
    setFeedback(null);

    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, customer_name, status, payment_status, payment_reference, order_items(product_name, quantity)"
      )
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      setFeedback({ type: "error", text: error.message });
    } else {
      setOrders((data ?? []) as RecentOrder[]);
      setFeedback({ type: "success", text: "Recent orders refreshed." });
    }

    setRefreshing(false);
  }

  async function handleStatusChange(orderId: string, nextStatus: string) {
    const previousOrders = orders;
    setUpdatingId(orderId);
    setFeedback(null);

    setOrders((current) =>
      current.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order
      )
    );

    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", orderId);

    if (error) {
      setOrders(previousOrders);
      setFeedback({ type: "error", text: error.message });
    } else {
      setFeedback({
        type: "success",
        text: `Order ${orderId.slice(0, 8)}… marked as ${nextStatus}.`,
      });
    }

    setUpdatingId(null);
  }

  return (
    <section className="mt-8 rounded-2xl bg-white p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl">Recent orders</h2>
          <p className="mt-1 text-xs text-stone-500">
            Showing {filteredOrders.length} of {orders.length} loaded orders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer, item, or ID..."
            className="rounded-full border border-black/15 px-4 py-2 text-sm outline-none focus:border-[#343d30]"
          />
          <button
            type="button"
            onClick={() => void refreshOrders()}
            disabled={refreshing}
            className="rounded-full border border-black/20 px-4 py-2 text-sm transition hover:bg-[#f7f3eb] disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
          <Link
            href="/admin/orders"
            className="rounded-full bg-[#343d30] px-4 py-2 text-sm text-white transition hover:bg-[#252c22]"
          >
            Full orders view
          </Link>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["all", ...STATUS_OPTIONS].map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-3.5 py-1.5 text-xs capitalize transition ${
                active
                  ? "bg-[#29251f] text-white"
                  : "bg-[#f7f3eb] text-[#6b655c] hover:bg-[#eee8dd] hover:text-[#29251f]"
              }`}
            >
              {status}
            </button>
          );
        })}
      </div>

      {feedback && (
        <p
          role="status"
          className={`mt-4 rounded-xl px-4 py-2.5 text-sm ${
            feedback.type === "error"
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-stone-500">
              <th className="py-3 font-normal">Order</th>
              <th className="py-3 font-normal">Customer</th>
              <th className="py-3 font-normal">Items</th>
              <th className="py-3 font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-stone-500">
                  No matching orders.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-black/5 last:border-0"
                >
                  <td className="py-4 break-all font-mono text-xs">
                    {order.id}
                  </td>
                  <td className="py-4">
                    {order.customer_name || "Customer"}
                  </td>
                  <td className="py-4">
                    {order.order_items
                      .map((item) => `${item.quantity} × ${item.product_name}`)
                      .join(", ")}
                  </td>
                  <td className="py-4">
                    <select
                      aria-label={`Status for order ${order.id}`}
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        void handleStatusChange(order.id, e.target.value)
                      }
                      className="rounded-full border border-black/15 bg-[#f7f3eb] px-3 py-1.5 text-xs capitalize text-[#29251f] disabled:opacity-50"
                    >
                      {STATUS_OPTIONS.filter((status) =>
                        canSelectStatus(order, status)
                      ).map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}