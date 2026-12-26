"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useShoppingBag } from "@/lib/shopping-bag";
import { whatsappHref } from "@/lib/store-contact";

export function ExitIntentModal() {
  const { items } = useShoppingBag();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    function onLeave(event: MouseEvent) {
      if (event.clientY <= 0 && items.length > 0) setOpen(true);
    }
    document.addEventListener("mouseout", onLeave);
    return () => document.removeEventListener("mouseout", onLeave);
  }, [items.length]);

  async function saveCart() {
    const token = crypto.randomUUID().slice(0, 12);
    const { error } = await supabase.from("saved_cart_links").insert({
      token,
      bag: items,
      email: email || null,
    });
    const url = `${window.location.origin}/bag?saved=${token}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard may be blocked.
    }
    window.localStorage.setItem("mars-saved-cart", JSON.stringify(items));
    setMessage(error ? "Bag saved on this device. Copy the link from your address bar after opening /bag." : `Cart link copied: ${url}`);
  }

  if (items.length === 0) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-3 z-40 rounded-full bg-[#072a4a] px-3 py-2 text-xs text-white shadow md:bottom-20"
      >
        Save my bag
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 text-[#06243d] shadow-xl">
        <h2 className="font-serif text-2xl">Save your bag</h2>
        <p className="mt-2 text-sm text-[#2f5270]">Keep these Ghana checkout items for later, or send the link on WhatsApp.</p>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email (optional)"
          className="mt-4 w-full rounded-xl border px-4 py-3 text-sm"
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => void saveCart()} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">
            Save cart link
          </button>
          <a
            href={whatsappHref(`Here is my MARS & CO. bag: ${typeof window !== "undefined" ? window.location.origin : ""}/bag`)}
            className="rounded-full bg-[#0f6a4d] px-4 py-2 text-sm text-white"
          >
            WhatsApp my bag
          </a>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full border px-4 py-2 text-sm">
            Close
          </button>
        </div>
        {message && <p className="mt-3 text-sm">{message}</p>}
      </div>
    </div>
  );
}
