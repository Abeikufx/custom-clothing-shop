"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

const steps = [
  ["Apply", "Tell us about your store."],
  ["Get approved", "We review your application."],
  ["Sell and deliver", "Seller product tools are coming next."],
];
const field = "mt-1 block w-full rounded-xl border border-stone-300 bg-[#ffffff] px-4 py-3 text-[#29251f]";
const button = "inline-block rounded-full bg-[#e8a54b] px-7 py-3.5 text-sm font-semibold text-[#062033] transition hover:-translate-y-0.5 hover:shadow-lg";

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

  return (
    <main className="min-h-screen bg-[#f7f3eb] pb-28 text-[#29251f]">
      <header className="bg-gradient-to-br from-[#062033] via-[#0a3a5c] to-[#0d6e8a] px-6 pb-20 pt-8 text-white">
        <div className="mx-auto max-w-4xl">
          <Link href="/" className="text-sm underline">&larr; Home</Link>
          <p className="mt-10 text-xs uppercase tracking-[0.25em] text-[#f3c98b]">For Ghanaian brands and makers</p>
          <h1 className="mt-3 max-w-xl font-serif text-5xl leading-tight">Sell your pieces on MARS &amp; CO.</h1>
          <p className="mt-4 max-w-md text-white/80">You deliver your items. We take payment and pay you, keeping 10% of item sales.</p>
          <a href="#apply" className={button + " mt-8"}>Start your application</a>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-8 px-6">
        <ol className="-mt-10 grid gap-4 sm:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="rounded-3xl bg-[#ffffff] p-6 shadow-md transition hover:-translate-y-1">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8a54b] font-semibold">{i + 1}</span>
              <h2 className="mt-4 font-serif text-xl">{title}</h2>
              <p className="mt-1 text-sm text-stone-600">{text}</p>
            </li>
          ))}
        </ol>

        <section className="rounded-3xl bg-[#343d30] p-8 text-center text-white">
          <p className="text-sm text-white/70">On a GHS 100 item sale</p>
          <p className="mt-2 font-serif text-4xl">You get GHS 90</p>
          <p className="mt-2 text-sm text-white/70">MARS &amp; CO. keeps GHS 10</p>
        </section>

        <section id="apply" className="scroll-mt-6 rounded-3xl bg-[#ffffff] p-6 shadow-md sm:p-8">
          <h2 className="font-serif text-3xl">Apply to sell</h2>
          <ul className="mt-4 space-y-2 rounded-2xl bg-[#f7f3eb] p-5 text-sm text-[#29251f]">
            <li>&#10003; Applying does not take any payment from you.</li>
            <li>&#10003; We review your application before your store is approved.</li>
            <li>&#10003; We keep 10% of item sales and pay you the rest.</li>
            <li>&#10003; Your mobile money number is for payouts. Never share your PIN or OTP with anyone.</li>
          </ul>
          <p className="mt-3 text-sm">
            Questions first? <a href="https://wa.me/233533611142" className="font-semibold underline">WhatsApp 0533611142</a> or <a href="mailto:skifx33@gmail.com" className="font-semibold underline">email us</a>.
          </p>
          {loading ? <p className="mt-4 animate-pulse">Loading...</p> : !userId ? (
            <div className="mt-4">
              <p className="mb-4 text-sm text-stone-600">Sign in or create an account first, then come back here.</p>
              <Link href="/account" className={button}>Sign in to apply</Link>
            </div>
          ) : store ? (
            <p className="mt-4 rounded-2xl bg-[#fde8c8] p-5">{store.name}: <strong className="capitalize">{store.status}</strong></p>
          ) : (
            <form onSubmit={apply} className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <label>Store name<input style={{ color: "#29251f", colorScheme: "light" }} name="name" required minLength={2} maxLength={60} className={field} /></label>
              <label>Phone number<input style={{ color: "#29251f", colorScheme: "light" }} name="phone" required type="tel" className={field} /></label>
              <label className="sm:col-span-2">Mobile money number for payouts<input style={{ color: "#29251f", colorScheme: "light" }} name="momo_number" required type="tel" className={field} /></label>
              <label className="sm:col-span-2">What do you sell?<textarea style={{ color: "#29251f", colorScheme: "light" }} name="description" required rows={3} className={field} /></label>
              <label className="flex items-start gap-2 sm:col-span-2">
                <input type="checkbox" required className="mt-1" />
                <span>My details are correct, I will deliver what I sell, and I accept the 10% commission.</span>
              </label>
              <button type="submit" className={button + " sm:col-span-2"}>Send application</button>
              {message && <p className="text-red-700 sm:col-span-2">{message}</p>}
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
