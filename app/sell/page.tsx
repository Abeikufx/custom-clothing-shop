"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

export default function SellPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [store, setStore] = useState<{ name: string; status: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data } = await supabase.from("stores").select("name, status").eq("owner_id", user.id).maybeSingle();
        setStore(data);
      }
      setLoading(false);
    }
    void load();
  }, []);

  async function apply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const { data, error } = await supabase.from("stores").insert(form).select("name, status").single();
    if (error) return setMessage(error.code === "23505" ? "That store name is taken." : error.message);
    setStore(data);
  }

  const field = "mt-1 block w-full rounded-xl border border-stone-300 px-4 py-3";
  return (
    <main className="min-h-screen bg-[#f7f3eb] px-5 py-8 text-[#29251f]">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm underline">&larr; Home</Link>
        <h1 className="mt-4 font-serif text-4xl">Sell on MARS &amp; CO.</h1>
        <p className="mt-3 text-sm">You list and deliver your items. Customers pay MARS &amp; CO., and we pay you, keeping 10% of item sales.</p>
        {loading ? <p className="mt-6">Loading...</p> : !userId ? (
          <Link href="/account" className="mt-6 inline-block underline">Sign in to apply</Link>
        ) : store ? (
          <p className="mt-6 rounded-2xl bg-white p-6">{store.name}: <strong className="capitalize">{store.status}</strong></p>
        ) : (
          <form onSubmit={apply} className="mt-6 space-y-4 rounded-2xl bg-white p-6 text-sm">
            <label className="block">Store name<input name="name" required minLength={2} maxLength={60} className={field} /></label>
            <label className="block">Phone number<input name="phone" required type="tel" className={field} /></label>
            <label className="block">Mobile money number for payouts<input name="momo_number" required type="tel" className={field} /></label>
            <label className="block">What do you sell?<textarea name="description" required rows={3} className={field} /></label>
            <button type="submit" className="rounded-full bg-[#343d30] px-6 py-3 text-white">Apply</button>
            {message && <p className="text-red-700">{message}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
