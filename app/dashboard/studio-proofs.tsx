"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingColumnError, isMissingRelationError } from "@/lib/schema-fallback";
import { PROOF_STEPS } from "@/lib/studio";

type StudioOrder = {
  id: string;
  garment_type: string;
  proof_status?: string | null;
  proof_url?: string | null;
  quote_amount?: number | null;
  status: string;
};

export function StudioProofs({ userId }: { userId: string }) {
  const [orders, setOrders] = useState<StudioOrder[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("custom_orders")
      .select("id, garment_type, proof_status, proof_url, quote_amount, status")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error && (isMissingRelationError(error) || isMissingColumnError(error))) {
      setMessage("Proof workflow appears after the Stage 2 migration.");
      return;
    }
    setOrders((data ?? []) as StudioOrder[]);
  }

  useEffect(() => {
    let cancelled = false;
    async function loadOrders() {
      const { data, error } = await supabase
        .from("custom_orders")
        .select("id, garment_type, proof_status, proof_url, quote_amount, status")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (cancelled) return;
      if (error && (isMissingRelationError(error) || isMissingColumnError(error))) {
        setMessage("Proof workflow appears after the Stage 2 migration.");
        return;
      }
      setOrders((data ?? []) as StudioOrder[]);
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

  return (
    <section className="mt-6 space-y-3">
      {orders.map((order) => (
        <article key={order.id} className="rounded-2xl bg-white p-4 text-sm">
          <p className="font-medium capitalize">{order.garment_type}</p>
          <p>Status: {order.proof_status || order.status}</p>
          {order.proof_url && <img src={order.proof_url} alt="Proof" className="mt-3 h-40 rounded-xl object-cover" />}
          <ol className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {PROOF_STEPS.map((step) => (
              <li key={step} className={step === order.proof_status ? "font-semibold" : "text-[#2f5270]"}>{step}</li>
            ))}
          </ol>
          {order.proof_status === "Proof Ready" && (
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void update(order.id, "Approved")} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-white">Approve proof</button>
              <button type="button" onClick={() => void update(order.id, "Revision Requested")} className="rounded-full border px-4 py-2">Request changes</button>
            </div>
          )}
        </article>
      ))}
      {orders.length === 0 && <p className="text-sm">No studio quotes yet. <a href="/custom-studio" className="underline">Open Custom Studio</a></p>}
      {message && <p className="text-sm">{message}</p>}
    </section>
  );
}
