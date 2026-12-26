"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { Countdown } from "@/app/components/countdown";
import { supabase } from "@/lib/supabase";
import { FALLBACK_DROPS, type MarsDrop } from "@/lib/drops";
import { isMissingRelationError } from "@/lib/schema-fallback";

export default function DropsPage() {
  const [drops, setDrops] = useState<MarsDrop[]>(FALLBACK_DROPS);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase
        .from("mars_drops")
        .select("*")
        .eq("published", true)
        .order("launch_at", { ascending: true });
      if (!active) return;
      if (!error && data?.length) setDrops(data as MarsDrop[]);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function joinWaitlist(event: FormEvent<HTMLFormElement>, drop: MarsDrop) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") || "").trim();
    const { error } = await supabase.from("drop_waitlist").insert({
      drop_id: drop.id.length === 36 ? drop.id : null,
      email,
    });
    if (error && !isMissingRelationError(error) && error.code !== "23505") {
      setMessage("Could not join the waitlist.");
      return;
    }
    window.localStorage.setItem(`mars-drop-waitlist:${drop.slug}`, email);
    setMessage(`You're on the notify list for ${drop.title}.`);
  }

  const flash = drops.find((drop) => drop.flash_sale);

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d]">
        <div className="mx-auto max-w-5xl">
          {flash && (
            <div className="mb-6 rounded-2xl bg-[#0d5ea8] px-5 py-4 text-white">
              <p className="text-xs uppercase tracking-[0.18em] text-[#b9daf0]">Flash sale</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <p>{flash.title} · {flash.flash_discount_percent}% off while the clock runs</p>
                {flash.ends_at && <Countdown target={flash.ends_at} />}
              </div>
            </div>
          )}
          <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">MARS Drops</p>
          <h1 className="mt-2 font-serif text-4xl">Scheduled launches</h1>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {drops.map((drop) => (
              <article key={drop.slug} className="rounded-3xl bg-[#e8f4fc] p-6">
                <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">
                  {drop.flash_sale ? "Flash sale" : "Limited edition"}
                </p>
                <h2 className="mt-2 font-serif text-3xl">{drop.title}</h2>
                <p className="mt-2 text-sm text-[#2f5270]">{drop.description}</p>
                <div className="mt-4">
                  <Countdown target={drop.launch_at} />
                </div>
                <p className="mt-4 text-sm">
                  Edition {drop.edition_size ?? "—"} · Remaining {drop.remaining ?? "—"}
                </p>
                <form onSubmit={(event) => void joinWaitlist(event, drop)} className="mt-4 flex gap-2">
                  <input name="email" type="email" required placeholder="Notify me" className="min-w-0 flex-1 rounded-full border px-4 py-2 text-sm" />
                  <button type="submit" className="rounded-full bg-[#072a4a] px-4 py-2 text-sm text-white">Waitlist</button>
                </form>
                <Link href={`/campaigns/${drop.slug}`} className="mt-4 inline-block text-sm underline">
                  Open campaign page
                </Link>
              </article>
            ))}
          </div>
          {message && <p className="mt-4 text-sm">{message}</p>}
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
