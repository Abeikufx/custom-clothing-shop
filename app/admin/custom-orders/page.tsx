"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type CustomOrder = {
  id: string;
  customer_name: string;
  phone: string;
  email: string | null;
  garment_type: string;
  print_placement: string;
  print_text: string | null;
  print_size: string;
  artwork_path: string | null;
  preview_path: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
  proof_status?: string | null;
  proof_url?: string | null;
  quote_amount?: number | null;
  revision_notes?: string | null;
  payment_status?: string | null;
  paid_amount?: number | null;
  design_payload?: unknown;
};

export default function AdminCustomOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;
      if (!user) {
        router.replace("/account");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!active) return;
      if (!["admin", "owner", "super_admin", "manager", "fulfilment", "support"].includes(profile?.role ?? "")) {
        router.replace("/dashboard");
        return;
      }

      const { data, error: loadError } = await supabase.rpc(
        "get_admin_custom_orders"
      );

      if (!active) return;
      if (loadError) {
        setError(loadError.message);
        setLoading(false);
        return;
      }

      const customOrders = (data ?? []) as CustomOrder[];
      setOrders(customOrders);

      const urlEntries = await Promise.all(
        customOrders.flatMap((order) =>
          [order.preview_path, order.artwork_path]
            .filter((path): path is string => Boolean(path))
            .map(async (path) => {
              const { data: signed } = await supabase.storage
                .from("custom-orders")
                .createSignedUrl(path, 60 * 60);
              return [path, signed?.signedUrl ?? ""] as const;
            })
        )
      );

      if (!active) return;
      setSignedUrls(
        Object.fromEntries(urlEntries.filter(([, url]) => Boolean(url)))
      );
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [router]);

  async function updateOrder(orderId: string, status: string, notes: string) {
    setSavingId(orderId);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("custom_orders")
      .update({ status, admin_notes: notes })
      .eq("id", orderId);

    if (updateError) {
      setError(updateError.message);
    } else {
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? { ...order, status, admin_notes: notes }
            : order
        )
      );
      setNotice("Custom order updated.");
    }

    setSavingId("");
  }

  if (loading) {
    return (
      <main className="sea-page min-h-screen bg-[#d7eefb] p-8 text-[#06243d]">
        Loading custom orders...
      </main>
    );
  }

  return (
    <main className="sea-page min-h-screen bg-[#d7eefb] px-6 py-8 text-[#06243d] sm:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
          <div>
            <Link href="/admin" className="text-sm underline underline-offset-4">
              Back to admin dashboard
            </Link>
            <h1 className="mt-3 font-serif text-4xl">Custom orders</h1>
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

        {orders.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-[#e8f4fc] p-6 text-sm text-[#2f5270]">
            No custom orders have been submitted yet.
          </p>
        ) : (
          <section className="mt-8 space-y-5">
            {orders.map((order) => (
              <CustomOrderCard
                key={order.id}
                order={order}
                previewUrl={
                  (order.preview_path && signedUrls[order.preview_path]) ||
                  (order.artwork_path && signedUrls[order.artwork_path]) ||
                  ""
                }
                saving={savingId === order.id}
                onSave={updateOrder}
              />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

function CustomOrderCard({
  order,
  previewUrl,
  saving,
  onSave,
}: {
  order: CustomOrder;
  previewUrl: string;
  saving: boolean;
  onSave: (orderId: string, status: string, notes: string) => Promise<void>;
}) {
  const [status, setStatus] = useState(order.status);
  const [notes, setNotes] = useState(order.admin_notes ?? "");

  return (
    <article className="grid gap-5 rounded-2xl bg-[#e8f4fc] p-6 lg:grid-cols-[240px_1fr]">
      {previewUrl ? (
        <img
          src={previewUrl}
          alt={`Custom order by ${order.customer_name}`}
          className="h-64 w-full rounded-2xl bg-[#d4ebf8] object-cover"
        />
      ) : (
        <div className="flex h-64 items-center justify-center rounded-2xl bg-[#d4ebf8] text-sm text-[#3a5d78]">
          Preview unavailable
        </div>
      )}

      <div>
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">
              Custom order
            </p>
            <h2 className="mt-1 font-serif text-2xl">{order.customer_name}</h2>
          </div>
          <p className="font-mono text-xs text-[#3a5d78]">{order.id}</p>
        </div>

        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[#3a5d78]">Phone</dt>
            <dd>{order.phone}</dd>
          </div>
          <div>
            <dt className="text-[#3a5d78]">Email</dt>
            <dd>{order.email || "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-[#3a5d78]">Garment</dt>
            <dd>{order.garment_type}</dd>
          </div>
          <div>
            <dt className="text-[#3a5d78]">Placement</dt>
            <dd>{order.print_placement}</dd>
          </div>
          <div>
            <dt className="text-[#3a5d78]">Print size</dt>
            <dd>{order.print_size}</dd>
          </div>
          <div>
            <dt className="text-[#3a5d78]">Submitted</dt>
            <dd>{new Date(order.created_at).toLocaleString()}</dd>
          </div>
        </dl>

        {order.print_text && (
          <p className="mt-4 rounded-xl bg-[#d7eefb] p-3 text-sm">
            <strong>Print text:</strong> {order.print_text}
          </p>
        )}

        <div className="mt-4 rounded-xl bg-white p-3 text-sm">
          <p>Proof: {order.proof_status || "Quote Requested"}</p>
          {order.quote_amount != null && <p>Quote: GHS {Number(order.quote_amount).toFixed(2)}</p>}
          <p>Payment: {order.payment_status || "unpaid"}{order.paid_amount ? ` · GHS ${Number(order.paid_amount).toFixed(2)}` : ""}</p>
          {order.revision_notes && <p className="mt-2">Customer markup: {order.revision_notes}</p>}
          {order.proof_url && <img src={order.proof_url} alt="Studio proof" className="mt-3 h-32 rounded-xl object-cover" />}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[180px_1fr]">
          <label className="text-sm">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-3 py-2"
            >
              <option>new</option>
              <option>reviewing</option>
              <option>approved</option>
              <option>in_production</option>
              <option>completed</option>
              <option>cancelled</option>
            </select>
          </label>
          <label className="text-sm">
            Admin notes
            <input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-3 py-2"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(order.id, status, notes)}
            className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save order"}
          </button>
          <button type="button" onClick={() => void onSave(order.id, "reviewing", notes || "Proof ready")} className="rounded-full border px-4 py-2 text-sm">Send proof</button>
          <button type="button" onClick={() => void onSave(order.id, "approved", notes)} className="rounded-full border px-4 py-2 text-sm">Mark approved</button>
          <button
            type="button"
            onClick={() => {
              const proofUrl = window.prompt("Proof image URL") || order.proof_url || "";
              const quote = window.prompt("Quote amount in GHS", String(order.quote_amount ?? "")) || "";
              void supabase
                .from("custom_orders")
                .update({
                  proof_status: "Proof Ready",
                  proof_url: proofUrl || null,
                  quote_amount: quote ? Number(quote) : order.quote_amount,
                  status: "reviewing",
                  admin_notes: notes,
                })
                .eq("id", order.id)
                .then(() => onSave(order.id, "reviewing", notes || "Proof ready"));
            }}
            className="rounded-full border px-4 py-2 text-sm"
          >
            Send proof + quote
          </button>
          <button type="button" onClick={() => void onSave(order.id, "in_production", notes)} className="rounded-full border px-4 py-2 text-sm">In production</button>
        </div>
      </div>
    </article>
  );
}
