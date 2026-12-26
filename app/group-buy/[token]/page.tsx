"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { clothingSizes } from "@/lib/shopping-bag";

type GroupBuy = {
  id: string;
  title: string;
  product_name: string;
  unit_price: number;
  status: string;
};

type Participant = {
  id: string;
  display_name: string;
  size: string;
  quantity: number;
  share_amount: number;
};

function GroupBuyContent() {
  const { token } = useParams<{ token: string }>();
  const [group, setGroup] = useState<GroupBuy | null>(null);
  const [people, setPeople] = useState<Participant[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data } = await supabase.from("group_buys").select("*").eq("token", token).maybeSingle();
    setGroup((data as GroupBuy) ?? null);
    if (data?.id) {
      const participants = await supabase.from("group_buy_participants").select("*").eq("group_buy_id", data.id);
      setPeople((participants.data ?? []) as Participant[]);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadGroup() {
      const { data } = await supabase.from("group_buys").select("*").eq("token", token).maybeSingle();
      if (!active) return;
      setGroup((data as GroupBuy) ?? null);
      if (data?.id) {
        const participants = await supabase.from("group_buy_participants").select("*").eq("group_buy_id", data.id);
        if (active) setPeople((participants.data ?? []) as Participant[]);
      }
    }
    void loadGroup();
    return () => {
      active = false;
    };
  }, [token]);

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!group) return;
    const form = new FormData(event.currentTarget);
    const quantity = Number(form.get("quantity") || 1);
    const { error } = await supabase.from("group_buy_participants").insert({
      group_buy_id: group.id,
      display_name: String(form.get("name") || "").trim(),
      size: String(form.get("size") || "M"),
      quantity,
      share_amount: quantity * Number(group.unit_price),
    });
    setMessage(error ? "Could not join this group order." : "You are on the group list.");
    await load();
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-10 text-[#06243d]">
        <section className="mx-auto max-w-xl rounded-3xl bg-white p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Group buy</p>
          <h1 className="mt-2 font-serif text-4xl">{group?.title || "Campus group order"}</h1>
          {group ? (
            <>
              <p className="mt-2 text-sm">{group.product_name} · {formatPriceGhs(Number(group.unit_price))} each</p>
              <ul className="mt-4 space-y-2 text-sm">
                {people.map((person) => (
                  <li key={person.id}>
                    {person.display_name} · {person.size} × {person.quantity} · {formatPriceGhs(Number(person.share_amount))}
                  </li>
                ))}
              </ul>
              <form onSubmit={(event) => void join(event)} className="mt-6 space-y-3">
                <input name="name" required placeholder="Your name" className="w-full rounded-xl border px-4 py-3" />
                <select name="size" className="w-full rounded-xl border px-4 py-3">
                  {clothingSizes.map((size) => <option key={size}>{size}</option>)}
                </select>
                <input name="quantity" type="number" min={1} max={20} defaultValue={1} className="w-full rounded-xl border px-4 py-3" />
                <button type="submit" className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">Join and see my GHS share</button>
              </form>
            </>
          ) : (
            <p className="mt-4 text-sm">This group link is not active yet.</p>
          )}
          {message && <p className="mt-3 text-sm">{message}</p>}
        </section>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function GroupBuyPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading group order...</main>}>
      <GroupBuyContent />
    </Suspense>
  );
}
