"use client";

import { FormEvent, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { isMissingFunctionError, isMissingRelationError } from "@/lib/schema-fallback";
import { nextTier, readLocalRewards, tierForPoints, VIP_TIERS, writeLocalRewards } from "@/lib/rewards";
import { whatsappHref } from "@/lib/store-contact";

export default function RewardsPage() {
  const [points, setPoints] = useState(0);
  const [history, setHistory] = useState<Array<{ reason: string; points: number }>>([]);
  const [referral, setReferral] = useState("MARSGUEST");
  const [birthday, setBirthday] = useState("");
  const [message, setMessage] = useState("");
  const tier = tierForPoints(points);
  const upcoming = nextTier(points);

  useEffect(() => {
    let active = true;
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        const local = readLocalRewards() ?? {
          points: 40,
          history: [{ reason: "Welcome preview", points: 40 }],
          referral: "MARSGUEST",
        };
        writeLocalRewards(local);
        if (active) {
          setPoints(local.points);
          setHistory(local.history);
          setReferral(local.referral);
        }
        return;
      }
      const ensured = await supabase.rpc("ensure_loyalty_account");
      const account = await supabase.from("loyalty_accounts").select("*").eq("user_id", user.id).maybeSingle();
      const ledger = await supabase.from("loyalty_ledger").select("reason, points").eq("user_id", user.id).order("created_at", { ascending: false });
      const profile = await supabase.from("profiles").select("birthday, referral_code").eq("id", user.id).maybeSingle();
      if (!active) return;
      if (ensured.error && isMissingFunctionError(ensured.error)) {
        setMessage("Rewards are using a local preview until the migration is applied.");
      }
      setPoints(Number(account.data?.points ?? 0));
      setHistory((ledger.data ?? []) as Array<{ reason: string; points: number }>);
      setReferral(profile.data?.referral_code || user.id.slice(0, 8).toUpperCase());
      setBirthday(profile.data?.birthday ?? "");
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function redeem() {
    try {
      const { data, error } = await supabase.rpc("redeem_loyalty_points", { p_points: 100 });
      if (error) {
        setMessage(isMissingFunctionError(error) ? "Redeem needs the rewards migration." : "Could not redeem points right now.");
        return;
      }
      setMessage(`Redeemed. Use discount code ${data} at checkout.`);
      setPoints((value) => Math.max(0, value - 100));
    } catch {
      setMessage("Could not redeem points right now.");
    }
  }

  async function saveBirthday(event: FormEvent) {
    event.preventDefault();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setMessage("Sign in to save a birthday.");
      return;
    }
    const { error } = await supabase.from("profiles").update({ birthday }).eq("id", user.id);
    setMessage(error && isMissingRelationError(error) ? "Birthday saved locally until migration." : error ? "Could not save birthday." : "Birthday saved.");
    if (!error) window.localStorage.setItem("mars-birthday", birthday);
  }

  const share = `/account?ref=${referral}`;

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d]">
        <div className="mx-auto max-w-4xl space-y-6">
          <section className="rounded-3xl bg-[#072a4a] p-6 text-white">
            <p className="text-xs uppercase tracking-[0.22em] text-[#7ec4f0]">MARS Rewards</p>
            <h1 className="mt-2 font-serif text-4xl">{tier.name}</h1>
            <p className="mt-2 text-sm text-[#b9daf0]">{points} points · {tier.perk}</p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-[#7ec4f0]" style={{ width: `${Math.min(100, upcoming ? (points / upcoming.min) * 100 : 100)}%` }} />
            </div>
            {upcoming && <p className="mt-2 text-xs">{upcoming.min - points} points to {upcoming.name}</p>}
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            {VIP_TIERS.map((item) => (
              <article key={item.name} className="rounded-2xl bg-[#e8f4fc] p-4">
                <p className="font-medium">{item.name}</p>
                <p className="mt-1 text-sm text-[#2f5270]">{item.min}+ lifetime points · {item.perk}</p>
              </article>
            ))}
          </section>

          <section className="rounded-3xl bg-white p-6">
            <h2 className="font-serif text-2xl">Redeem points</h2>
            <p className="mt-2 text-sm">100 points becomes a checkout reward code.</p>
            <button type="button" onClick={() => void redeem()} className="mt-4 rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">Redeem 100 points</button>
            <ul className="mt-4 space-y-2 text-sm">
              {history.map((row, index) => (
                <li key={index}>{row.reason} ({row.points})</li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl bg-white p-6">
            <h2 className="font-serif text-2xl">Gift points</h2>
            <p className="mt-2 text-sm">Send MARS Rewards points to a friend by email or handle from your dashboard.</p>
            <a href="/dashboard" className="mt-3 inline-block underline">Open dashboard rewards</a>
          </section>

          <section className="rounded-3xl bg-white p-6">
            <h2 className="font-serif text-2xl">Referral programme</h2>
            <p className="mt-2 text-sm">Your code: <strong>{referral}</strong></p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(`${window.location.origin}${share}`)}
                className="rounded-full border px-4 py-2 text-sm"
              >
                Copy link
              </button>
              <button
                type="button"
                onClick={() =>
                  window.open(
                    whatsappHref(`Join me at MARS & CO. with code ${referral}: ${window.location.origin}${share}`),
                    "_blank",
                    "noopener"
                  )
                }
                className="rounded-full bg-[#0f6a4d] px-4 py-2 text-sm text-white"
              >
                Share on WhatsApp
              </button>
            </div>
          </section>

          <form onSubmit={(event) => void saveBirthday(event)} className="rounded-3xl bg-white p-6">
            <h2 className="font-serif text-2xl">Birthday rewards</h2>
            <input type="date" value={birthday} onChange={(event) => setBirthday(event.target.value)} className="mt-3 rounded-xl border px-4 py-3" />
            <button type="submit" className="ml-3 rounded-full bg-[#072a4a] px-4 py-2 text-sm text-white">Save</button>
            {birthday && <p className="mt-3 text-sm">Birthday reward eligibility is shown here once your date is saved.</p>}
          </form>
          {message && <p className="text-sm">{message}</p>}
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
