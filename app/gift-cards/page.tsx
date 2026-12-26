"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { isMissingFunctionError } from "@/lib/schema-fallback";

const PRESETS = [50, 100, 200, 500];

function GiftCardsContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");
  const [amount, setAmount] = useState(100);
  const [message, setMessage] = useState("");
  const [balance, setBalance] = useState<string>("");

  useEffect(() => {
    if (!reference) return;
    void fetch("/api/gift-cards/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference }),
    })
      .then((response) => response.json())
      .then((result) => {
        setMessage(
          result.success
            ? `Payment verified. Gift card ${result.code} is active.`
            : result.error || "Gift card payment is still pending verification."
        );
      });
  }, [reference]);

  async function purchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/gift-cards/purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount,
        recipientName: form.get("recipientName"),
        recipientEmail: form.get("recipientEmail"),
        message: form.get("message"),
      }),
    });
    const result = await response.json();
    if (!response.ok || !result.authorizationUrl) {
      setMessage(result.error || "Could not start gift card checkout.");
      return;
    }
    window.location.assign(result.authorizationUrl);
  }

  async function checkBalance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") || "");
    const { data, error } = await supabase.rpc("gift_card_balance", { p_code: code });
    if (error) {
      setBalance(isMissingFunctionError(error) ? "Balance check needs the latest migration." : "No active balance found.");
      return;
    }
    setBalance(data == null ? "No active balance found." : formatPriceGhs(Number(data)));
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen overflow-x-hidden px-4 py-8 text-[#06243d]">
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2">
          <section className="rounded-3xl bg-[#e8f4fc] p-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">Gift cards</p>
            <h1 className="mt-2 font-serif text-4xl">Send store credit</h1>
            <p className="mt-3 text-sm text-[#2f5270]">
              Cards activate only after Paystack verification. Screenshots are not treated as payment.
            </p>
            <form onSubmit={(event) => void purchase(event)} className="mt-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button key={preset} type="button" onClick={() => setAmount(preset)} className={`rounded-full px-4 py-2 text-sm ${amount === preset ? "bg-[#072a4a] text-white" : "bg-white"}`}>
                    {formatPriceGhs(preset)}
                  </button>
                ))}
              </div>
              <label className="block text-sm">Custom amount (GHS)
                <input type="number" min={50} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="mt-2 w-full rounded-xl border px-4 py-3" />
              </label>
              <input name="recipientName" required placeholder="Recipient name" className="w-full rounded-xl border px-4 py-3" />
              <input name="recipientEmail" type="email" required placeholder="Recipient email" className="w-full rounded-xl border px-4 py-3" />
              <textarea name="message" rows={3} placeholder="Personal message" className="w-full rounded-xl border px-4 py-3" />
              <button type="submit" className="rounded-full bg-[#0d5ea8] px-6 py-3 text-sm text-white">Pay with Paystack</button>
            </form>
          </section>
          <section className="rounded-3xl bg-white p-6">
            <h2 className="font-serif text-2xl">Check a balance</h2>
            <form onSubmit={(event) => void checkBalance(event)} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input name="code" required placeholder="MARS-XXXXXXXX" className="min-w-0 flex-1 rounded-full border px-4 py-2" />
              <button type="submit" className="rounded-full bg-[#072a4a] px-4 py-2 text-sm text-white">Check</button>
            </form>
            {balance && <p className="mt-3 text-sm">{balance}</p>}
            {message && <p className="mt-4 text-sm">{message}</p>}
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function GiftCardsPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading gift cards...</main>}>
      <GiftCardsContent />
    </Suspense>
  );
}
