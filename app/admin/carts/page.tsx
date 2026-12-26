"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { whatsappHref } from "@/lib/store-contact";
import { isMissingRelationError } from "@/lib/schema-fallback";
import { logAdminAction } from "@/lib/audit";

type Cart = {
  id: string;
  email: string | null;
  phone: string | null;
  bag: unknown;
  recovery_status?: string | null;
  updated_at: string;
};

export default function AdminCartsPage() {
  const [carts, setCarts] = useState<Cart[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("abandoned_carts")
      .select("id, email, phone, bag, recovery_status, updated_at")
      .order("updated_at", { ascending: false });
    if (error) {
      setMessage(isMissingRelationError(error) ? "Apply the Wave 2 migration to view abandoned carts." : error.message);
      return;
    }
    setCarts((data ?? []) as Cart[]);
  }

  useEffect(() => {
    let active = true;
    async function loadCarts() {
      const { data, error } = await supabase
        .from("abandoned_carts")
        .select("id, email, phone, bag, recovery_status, updated_at")
        .order("updated_at", { ascending: false });
      if (!active) return;
      if (error) {
        setMessage(isMissingRelationError(error) ? "Apply the Wave 2 migration to view abandoned carts." : error.message);
        return;
      }
      setCarts((data ?? []) as Cart[]);
    }
    void loadCarts();
    return () => {
      active = false;
    };
  }, []);

  async function mark(id: string, status: string) {
    await supabase.from("abandoned_carts").update({
      recovery_status: status,
      last_contacted_at: new Date().toISOString(),
      recovery_channel: status === "contacted" ? "whatsapp" : null,
      recovered: status === "recovered",
    }).eq("id", id);
    await logAdminAction("abandoned_cart_" + status, "abandoned_carts", id);
    await load();
  }

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-4xl">Abandoned carts</h1>
        {message && <p className="mt-3 text-sm">{message}</p>}
        <div className="mt-6 space-y-4">
          {carts.map((cart) => (
            <article key={cart.id} className="rounded-3xl bg-[#e8f4fc] p-5 text-sm">
              <p>{cart.email || "No email"} · {cart.phone || "No phone"}</p>
              <p className="mt-1 text-xs text-[#2f5270]">{cart.recovery_status || "open"} · {new Date(cart.updated_at).toLocaleString()}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {cart.phone && (
                  <a
                    href={whatsappHref(`Hello, your MARS & CO. bag is still waiting. Reply here and we will help you finish checkout.`)}
                    className="rounded-full bg-[#0f6b5c] px-4 py-2 text-xs text-white"
                    onClick={() => void mark(cart.id, "contacted")}
                  >
                    WhatsApp recovery
                  </a>
                )}
                {cart.email && (
                  <a href={`mailto:${cart.email}?subject=Your MARS %26 CO. bag`} className="rounded-full border px-4 py-2 text-xs">
                    Email recovery
                  </a>
                )}
                <button type="button" onClick={() => void mark(cart.id, "recovered")} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-xs text-white">
                  Mark recovered
                </button>
              </div>
            </article>
          ))}
          {carts.length === 0 && !message && <p>No abandoned carts yet.</p>}
        </div>
      </div>
    </main>
  );
}
