"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

export function NotifyMeForm({
  productId,
  size,
}: {
  productId: string;
  size?: string;
}) {
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() && !whatsapp.trim()) {
      setMessage("Add an email or WhatsApp number.");
      return;
    }
    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = await supabase.from("stock_alerts").insert({
      product_id: productId,
      size: size || null,
      email: email.trim() || null,
      whatsapp: whatsapp.trim() || null,
      user_id: user?.id ?? null,
    });
    setSaving(false);
    if (error) {
      setMessage(
        isMissingRelationError(error)
          ? "We'll keep this request on file once alerts are migrated. WhatsApp us if you need it sooner."
          : "Could not save that alert. Try again."
      );
      try {
        const key = "mars-stock-alerts";
        const current = JSON.parse(window.localStorage.getItem(key) || "[]") as unknown[];
        window.localStorage.setItem(
          key,
          JSON.stringify([{ productId, size, email, whatsapp }, ...current].slice(0, 20))
        );
      } catch {
        // Local fallback is best-effort.
      }
      return;
    }
    setMessage("We'll ping you when this piece is back.");
    setEmail("");
    setWhatsapp("");
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="mt-4 rounded-2xl bg-[#e8f4fc] p-4 text-sm">
      <p className="font-medium">Notify me when back in stock</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          className="rounded-xl border px-3 py-2"
        />
        <input
          value={whatsapp}
          onChange={(event) => setWhatsapp(event.target.value)}
          placeholder="WhatsApp number"
          className="rounded-xl border px-3 py-2"
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="mt-3 rounded-full bg-[#0d5ea8] px-4 py-2 text-white disabled:opacity-60"
      >
        {saving ? "Saving..." : "Notify Me When Back in Stock"}
      </button>
      {message && <p className="mt-2 text-xs text-[#2f5270]">{message}</p>}
    </form>
  );
}
