"use client";

import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";

const TIMELINE = [
  { key: "processing", label: "Processing" },
  { key: "ready", label: "Dispatched" },
  { key: "shipped", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

function TrackContent() {
  const searchParams = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get("order") ?? "");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<{
    id: string;
    status: string;
    payment_status: string;
    rider_name?: string | null;
    rider_phone?: string | null;
    rider_eta_start?: string | null;
    rider_eta_end?: string | null;
    split_shipment?: boolean | null;
    shipments?: Array<{ kind: string; status: string; tracking_note: string }>;
    fulfilment_method?: string | null;
    delivery_proof_url?: string | null;
  } | null>(null);
  const [message, setMessage] = useState("");

  async function track(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setResult(null);
    const { data, error } = await supabase.rpc("track_order", {
      p_order_id: orderId.trim(),
      p_phone: phone.trim(),
    });
    if (error || !data) {
      setMessage("No matching order was found. Check the order number and phone.");
      return;
    }
    setResult(data as {
      id: string;
      status: string;
      payment_status: string;
      rider_name?: string | null;
      rider_phone?: string | null;
      rider_eta_start?: string | null;
      rider_eta_end?: string | null;
      split_shipment?: boolean | null;
      shipments?: Array<{ kind: string; status: string; tracking_note: string }>;
      fulfilment_method?: string | null;
      delivery_proof_url?: string | null;
    });
  }

  const currentIndex = result
    ? TIMELINE.findIndex((step) => step.key === result.status)
    : -1;

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen px-4 py-10">
        <section className="mx-auto max-w-xl rounded-3xl bg-white p-6 sm:p-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">Live tracking</p>
          <h1 className="mt-2 font-serif text-4xl">Track your order</h1>
          <form onSubmit={(event) => void track(event)} className="mt-6 space-y-4">
            <label className="block text-sm">
              Order number
              <input value={orderId} onChange={(event) => setOrderId(event.target.value)} className="mt-2 w-full rounded-xl border px-4 py-3" />
            </label>
            <label className="block text-sm">
              Phone number used at checkout
              <input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 w-full rounded-xl border px-4 py-3" />
            </label>
            <button type="submit" className="rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white">
              Track order
            </button>
          </form>
          {message && <p className="mt-4 text-sm text-red-700">{message}</p>}
          {result && (
            <div className="mt-8">
              <p className="text-sm">Payment: {result.payment_status}</p>
              {result.rider_name && (
                <p className="mt-2 text-sm">Rider {result.rider_name}{result.rider_phone ? ` · ${result.rider_phone}` : ""}</p>
              )}
              {result.fulfilment_method === "pickup" && <p className="mt-2 text-sm">Studio self-pickup</p>}
              {result.status === "delivered" && result.delivery_proof_url && (
                <img src={result.delivery_proof_url} alt="Delivery proof" className="mt-3 max-h-56 rounded-2xl object-cover" />
              )}
              {result.split_shipment && (
                <ul className="mt-3 space-y-1 text-sm">
                  {(result.shipments ?? []).map((shipment) => (
                    <li key={shipment.kind}>{shipment.kind.replaceAll("_", " ")} · {shipment.status}</li>
                  ))}
                </ul>
              )}
              <ol className="mt-4 space-y-3">
                {TIMELINE.map((step, index) => (
                  <li key={step.key} className="flex items-center gap-3 text-sm">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full ${index <= currentIndex || result.status === "delivered" ? "bg-[#0d6e8a] text-white" : "bg-[#d7eef4]"}`}>
                      {index + 1}
                    </span>
                    <span className={index === currentIndex ? "font-semibold" : ""}>{step.label}</span>
                  </li>
                ))}
              </ol>
              {result.status === "pending" && (
                <p className="mt-4 text-sm text-[#4d6a78]">
                  Waiting for verified payment before processing begins.
                </p>
              )}
            </div>
          )}
        </section>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading tracking...</main>}>
      <TrackContent />
    </Suspense>
  );
}
