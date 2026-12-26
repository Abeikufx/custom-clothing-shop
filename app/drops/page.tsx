"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { Countdown } from "@/app/components/countdown";
import { supabase } from "@/lib/supabase";
import { FALLBACK_DROPS, type MarsDrop } from "@/lib/drops";
import { isMissingRelationError } from "@/lib/schema-fallback";
import { whatsappHref } from "@/lib/store-contact";
import { DropQaTicker } from "@/app/components/drop-qa-ticker";
import { MysteryBoxPicker } from "@/app/components/mystery-box-picker";

export default function DropsPage() {
  const [drops, setDrops] = useState<MarsDrop[]>(FALLBACK_DROPS);
  const [message, setMessage] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [vaultOpen, setVaultOpen] = useState(false);
  const [tab, setTab] = useState<"drops" | "vault">("drops");
  const [phone, setPhone] = useState("");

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

  async function unlockVault(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { error } = await supabase.rpc("redeem_early_access_code", { p_code: accessCode });
    if (error) {
      setMessage("That early-access code is not valid.");
      return;
    }
    setVaultOpen(true);
    setTab("vault");
    setMessage("Early access unlocked.");
  }

  async function saveWhatsAppReminder(event: FormEvent<HTMLFormElement>, drop: MarsDrop) {
    event.preventDefault();
    const { error } = await supabase.from("whatsapp_reminders").insert({
      drop_id: drop.id.length === 36 ? drop.id : null,
      phone,
      consent: true,
    });
    if (error && !isMissingRelationError(error)) {
      setMessage("Could not save that WhatsApp reminder.");
      return;
    }
    setMessage("WhatsApp reminder saved.");
  }

  const flash = drops.find((drop) => drop.flash_sale);
  const visibleDrops = tab === "vault" ? drops : drops.filter((drop) => !(drop as MarsDrop & { vip_only?: boolean }).vip_only);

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
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setTab("drops")} className={`rounded-full px-4 py-2 text-sm ${tab === "drops" ? "bg-[#072a4a] text-white" : "bg-white"}`}>Drops</button>
            <button type="button" onClick={() => setTab("vault")} className={`rounded-full px-4 py-2 text-sm ${tab === "vault" ? "bg-[#072a4a] text-white" : "bg-white"}`}>VIP vault</button>
          </div>
          <form onSubmit={(event) => void unlockVault(event)} className="mt-4 flex gap-2">
            <input value={accessCode} onChange={(event) => setAccessCode(event.target.value)} placeholder="Fan club early-access code" className="min-w-0 flex-1 rounded-full border px-4 py-2 text-sm" />
            <button type="submit" className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">Unlock</button>
          </form>
          {message && <p className="mt-3 text-sm">{message}</p>}
          {tab === "vault" && !vaultOpen && (
            <p className="mt-3 text-sm text-[#2f5270]">VIP vault opens for Reef tier and above, or with a fan-club code such as FANCLUB.</p>
          )}
          {tab === "vault" && vaultOpen && (
            <article className="mt-4 rounded-3xl bg-[#072a4a] p-5 text-white">
              <p className="text-xs uppercase tracking-[0.16em] text-[#b9daf0]">Members vault</p>
              <h2 className="mt-2 font-serif text-2xl">Early studio access</h2>
              <p className="mt-2 text-sm text-white/80">Fan-club codes unlock numbered pieces before the public countdown ends.</p>
            </article>
          )}
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {visibleDrops.map((drop) => (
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
                <form onSubmit={(event) => void saveWhatsAppReminder(event, drop)} className="mt-2 flex gap-2">
                  <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="WhatsApp number" className="min-w-0 flex-1 rounded-full border px-4 py-2 text-sm" />
                  <button type="submit" className="rounded-full bg-[#0f6b5c] px-4 py-2 text-sm text-white">Remind me</button>
                </form>
                <div className="mt-3 flex flex-wrap gap-3 text-sm">
                  <a
                    href={whatsappHref(`Remind me about the ${drop.title} drop from MARS & CO.`)}
                    className="underline"
                  >
                    Open WhatsApp reminder
                  </a>
                  <Link href={`/campaigns/${drop.slug}`} className="underline">
                    Open campaign page
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <MysteryBoxPicker />
          <DropQaTicker />
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
