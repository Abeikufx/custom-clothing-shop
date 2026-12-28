"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Store = { id: string; name: string; phone: string; momo_number: string; description: string; status: string };

export default function AdminStoresPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase.from("stores").select("*").order("created_at", { ascending: false });
    if (error) return setMessage(error.message);
    setStores(data as Store[]);
  }

  useEffect(() => { void load(); }, []);

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("stores").update({ status }).eq("id", id);
    if (error) return setMessage(error.message);
    await load();
  }

  return (
    <main className="min-h-screen bg-[#f7f3eb] px-5 py-8 text-[#29251f]">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-serif text-4xl">Stores</h1>
        <p className="mt-2 text-sm">{message || (stores.length ? "" : "No applications yet.")}</p>
        {stores.map((s) => (
          <article key={s.id} className="mt-4 rounded-2xl bg-white p-5 text-sm">
            <h2 className="font-serif text-xl">{s.name} <span className="text-xs capitalize">({s.status})</span></h2>
            <p className="mt-1">{s.description}</p>
            <p className="mt-1">Phone: {s.phone} | MoMo: {s.momo_number}</p>
            <div className="mt-3 flex gap-2">
              {s.status !== "approved" && <button type="button" onClick={() => void setStatus(s.id, "approved")} className="rounded-full bg-[#343d30] px-4 py-2 text-white">Approve</button>}
              {s.status !== "suspended" && <button type="button" onClick={() => void setStatus(s.id, "suspended")} className="rounded-full border px-4 py-2">Suspend</button>}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
