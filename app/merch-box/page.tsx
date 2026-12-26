"use client";

import { FormEvent, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { clothingSizes } from "@/lib/shopping-bag";
import { DELIVERY_ZONES } from "@/lib/delivery";

export default function MerchBoxPage() {
  const [status, setStatus] = useState("none");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from("merch_box_subscriptions").select("status").eq("user_id", user.id).maybeSingle();
      if (data?.status) setStatus(data.status);
    });
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setMessage("Sign in to start a monthly merch box.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const { error } = await supabase.from("merch_box_subscriptions").upsert({
      user_id: user.id,
      size: String(form.get("size") || "M"),
      style_preference: String(form.get("style") || "mixed"),
      delivery_zone: String(form.get("zone") || "accra"),
      status: "active",
      updated_at: new Date().toISOString(),
    });
    setMessage(error ? "Could not save the merch box yet." : "Monthly merch box saved. Manage pause or skip in your dashboard.");
    setStatus("active");
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-10 text-[#06243d]">
        <form onSubmit={(event) => void save(event)} className="mx-auto max-w-xl space-y-4 rounded-3xl bg-white p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Monthly merch box</p>
          <h1 className="font-serif text-4xl">Ghana studio subscription</h1>
          <p className="text-sm text-[#2f5270]">Curated pieces packed in Accra. Pause or skip anytime from your dashboard. Delivery stays on Ghana zones, including Central Region GHS 0.</p>
          <select name="size" className="w-full rounded-xl border px-4 py-3">{clothingSizes.map((size) => <option key={size}>{size}</option>)}</select>
          <select name="style" className="w-full rounded-xl border px-4 py-3">
            <option value="streetwear">Streetwear</option>
            <option value="artist_merch">Artist merch</option>
            <option value="mixed">Mixed</option>
          </select>
          <select name="zone" className="w-full rounded-xl border px-4 py-3">
            {DELIVERY_ZONES.map((zone) => <option key={zone.id} value={zone.id}>{zone.label}</option>)}
          </select>
          <button type="submit" className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">
            {status === "active" ? "Update merch box" : "Start merch box"}
          </button>
          {message && <p className="text-sm">{message}</p>}
        </form>
      </main>
      <StorefrontFooter />
    </>
  );
}
