"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingColumnError, isMissingRelationError } from "@/lib/schema-fallback";
import { PROOF_STEPS, type StudioDesign } from "@/lib/studio";
import { formatPriceGhs } from "@/lib/format-price";
import { useRouter } from "next/navigation";
import { normalizeDesign } from "@/lib/studio";

type StudioOrder = {
  id: string;
  garment_type: string;
  proof_status?: string | null;
  proof_url?: string | null;
  quote_amount?: number | null;
  revision_notes?: string | null;
  payment_status?: string | null;
  paid_amount?: number | null;
  status: string;
  created_at?: string;
  design_payload?: unknown;
};

type ProofEvent = {
  id: string;
  custom_order_id: string;
  actor: string;
  event_type: string;
  notes: string;
  created_at: string;
};

export function StudioProofs({ userId }: { userId: string }) {
  const router = useRouter();
  const [orders, setOrders] = useState<StudioOrder[]>([]);
  const [events, setEvents] = useState<ProofEvent[]>([]);
  const [message, setMessage] = useState("");
  const [payingId, setPayingId] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("custom_orders")
      .select("id, garment_type, proof_status, proof_url, quote_amount, revision_notes, payment_status, paid_amount, status, created_at, design_payload")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error && (isMissingRelationError(error) || isMissingColumnError(error))) {
      const fallback = await supabase
        .from("custom_orders")
        .select("id, garment_type, proof_status, proof_url, quote_amount, status")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (fallback.error) {
        setMessage("Proof workflow appears after the Stage 2 migration.");
        return;
      }
      setOrders((fallback.data ?? []) as StudioOrder[]);
      return;
    }
    const rows = (data ?? []) as StudioOrder[];
    setOrders(rows);
    if (rows.length) {
      const timeline = await supabase
        .from("custom_order_events")
        .select("id, custom_order_id, actor, event_type, notes, created_at")
        .in("custom_order_id", rows.map((row) => row.id))
        .order("created_at", { ascending: true });
      if (!timeline.error) setEvents((timeline.data ?? []) as ProofEvent[]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function loadOrders() {
      const { data, error } = await supabase
        .from("custom_orders")
        .select("id, garment_type, proof_status, proof_url, quote_amount, revision_notes, payment_status, paid_amount, status, created_at, design_payload")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (cancelled) return;
      if (error && (isMissingRelationError(error) || isMissingColumnError(error))) {
        const fallback = await supabase
          .from("custom_orders")
          .select("id, garment_type, proof_status, proof_url, quote_amount, status")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });
        if (cancelled) return;
        if (fallback.error) {
          setMessage("Proof workflow appears after the Stage 2 migration.");
          return;
        }
        setOrders((fallback.data ?? []) as StudioOrder[]);
        return;
      }
      const rows = (data ?? []) as StudioOrder[];
      setOrders(rows);
      if (rows.length) {
        const timeline = await supabase
          .from("custom_order_events")
          .select("id, custom_order_id, actor, event_type, notes, created_at")
          .in("custom_order_id", rows.map((row) => row.id))
          .order("created_at", { ascending: true });
        if (!cancelled && !timeline.error) setEvents((timeline.data ?? []) as ProofEvent[]);
      }
    }
    void loadOrders();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function update(id: string, status: "Approved" | "Revision Requested") {
    const notes = status === "Revision Requested" ? window.prompt("What should change?") || "" : "";
    const { error } = await supabase.rpc("customer_update_proof", {
      p_order_id: id,
      p_status: status,
      p_notes: notes,
    });
    setMessage(error ? "Could not update that proof." : `Proof marked ${status}.`);
    await load();
  }

  async function payQuote(order: StudioOrder, mode: "deposit" | "full") {
    setPayingId(order.id);
    setMessage("");
    const response = await fetch("/api/paystack/custom-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customOrderId: order.id, mode }),
    });
    const result = await response.json();
    setPayingId("");
    if (!response.ok || !result.authorizationUrl) {
      setMessage(result.error || "Could not start Paystack for this quote.");
      return;
    }
    window.location.assign(result.authorizationUrl);
  }

  return (
    <section className="mt-6 space-y-3">
      {orders.map((order) => {
        const timeline = events.filter((event) => event.custom_order_id === order.id);
        const approved = order.proof_status === "Approved" && Number(order.quote_amount) > 0;
        const unpaid = !order.payment_status || order.payment_status === "unpaid" || order.payment_status === "failed" || order.payment_status === "pending";
        return (
          <article key={order.id} className="rounded-2xl bg-white p-4 text-sm">
            <p className="font-medium capitalize">{order.garment_type}</p>
            <p>Status: {order.proof_status || order.status}</p>
            {order.quote_amount != null && <p>Quote {formatPriceGhs(Number(order.quote_amount))}</p>}
            {order.proof_url && <img src={order.proof_url} alt="Proof" className="mt-3 h-40 rounded-xl object-cover" />}
            <ol className="mt-3 flex flex-wrap gap-2 text-[11px]">
              {PROOF_STEPS.map((step) => (
                <li key={step} className={step === order.proof_status ? "font-semibold" : "text-[#2f5270]"}>{step}</li>
              ))}
            </ol>
            <div className="mt-3 rounded-xl bg-[#e8f4fc] p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0d5ea8]">Revision timeline</p>
              {timeline.length === 0 ? (
                <p className="mt-2 text-xs text-[#2f5270]">
                  {order.revision_notes || "Timeline updates appear after the Wave 1 migration."}
                </p>
              ) : (
                <ol className="mt-2 space-y-2">
                  {timeline.map((event) => (
                    <li key={event.id}>
                      <span className="font-medium">{event.event_type}</span>
                      <span className="text-[#2f5270]"> · {event.actor} · {new Date(event.created_at).toLocaleString()}</span>
                      {event.notes && <p className="text-xs">{event.notes}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </div>
            {order.proof_status === "Proof Ready" && (
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => void update(order.id, "Approved")} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-white">Approve proof</button>
                <button type="button" onClick={() => void update(order.id, "Revision Requested")} className="rounded-full border px-4 py-2">Request changes</button>
              </div>
            )}
            {approved && unpaid && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={payingId === order.id}
                  onClick={() => void payQuote(order, "deposit")}
                  className="rounded-full bg-[#072a4a] px-4 py-2 text-white disabled:opacity-60"
                >
                  Pay 50% Deposit via Paystack
                </button>
                <button
                  type="button"
                  disabled={payingId === order.id}
                  onClick={() => void payQuote(order, "full")}
                  className="rounded-full border px-4 py-2 disabled:opacity-60"
                >
                  Pay Quote via Paystack
                </button>
              </div>
            )}
            {order.payment_status === "deposit_paid" && (
              <p className="mt-2 text-xs">Deposit received{order.paid_amount ? ` · ${formatPriceGhs(Number(order.paid_amount))}` : ""}. Pay the balance when you are ready.</p>
            )}
            {order.payment_status === "paid" && <p className="mt-2 text-xs">Quote paid in full.</p>}
            <button
              type="button"
              className="mt-3 rounded-full bg-[#072a4a] px-4 py-2 text-xs text-white"
              onClick={() => {
                window.sessionStorage.setItem(
                  "mars-studio-reorder",
                  JSON.stringify({
                    name: `${order.garment_type} reorder`,
                    payload: normalizeDesign((order.design_payload ?? {}) as Partial<StudioDesign>),
                  })
                );
                router.push(`/custom-studio?reorder=${order.id}`);
              }}
            >
              Reorder This Design
            </button>
          </article>
        );
      })}
      {orders.length === 0 && <p className="text-sm">No studio quotes yet. <a href="/custom-studio" className="underline">Open Custom Studio</a></p>}
      {message && <p className="text-sm">{message}</p>}
    </section>
  );
}
