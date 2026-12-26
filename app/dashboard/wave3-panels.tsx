"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { BADGE_LABELS } from "@/lib/wave3";
import { nextTier, tierForPoints } from "@/lib/rewards";
import { formatPriceGhs } from "@/lib/format-price";

export function Wave3DashboardPanels({ userId }: { userId: string }) {
  const [badges, setBadges] = useState<string[]>([]);
  const [credit, setCredit] = useState(0);
  const [perks, setPerks] = useState<Array<{ title: string; payload: string }>>([]);
  const [anniversary, setAnniversary] = useState("");
  const [tierModal, setTierModal] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [boxStatus, setBoxStatus] = useState("");
  const [sms, setSms] = useState(false);
  const [slips, setSlips] = useState<Array<{ exchange_slip: string | null; exchange_instructions: string | null }>>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      await supabase.rpc("refresh_collector_badges", { p_user_id: userId });
      const [badgeRows, profile, unlocks, loyalty, box, aftercare] = await Promise.all([
        supabase.from("collector_badges").select("badge_key").eq("user_id", userId),
        supabase.from("profiles").select("store_credit_balance, sms_opt_in").eq("id", userId).maybeSingle(),
        supabase.from("digital_perk_unlocks").select("perk_id, digital_perks(title, payload)").eq("user_id", userId),
        supabase.from("loyalty_accounts").select("points, tier").eq("user_id", userId).maybeSingle(),
        supabase.from("merch_box_subscriptions").select("status").eq("user_id", userId).maybeSingle(),
        supabase.from("aftercare_requests").select("exchange_slip, exchange_instructions").eq("user_id", userId),
      ]);
      if (!active) return;
      setBadges((badgeRows.data ?? []).map((row) => row.badge_key));
      setCredit(Number(profile.data?.store_credit_balance ?? 0));
      setSms(Boolean(profile.data?.sms_opt_in));
      setPerks(
        ((unlocks.data ?? []) as Array<{ digital_perks: { title: string; payload: string } | Array<{ title: string; payload: string }> | null }>)
          .flatMap((row) => (Array.isArray(row.digital_perks) ? row.digital_perks : row.digital_perks ? [row.digital_perks] : []))
      );
      const points = Number(loyalty.data?.points ?? 0);
      const current = tierForPoints(points).name;
      const stored = window.localStorage.getItem("mars-tier-seen");
      if (stored && stored !== current && nextTier(0)) setTierModal(current);
      window.localStorage.setItem("mars-tier-seen", current);
      setBoxStatus(box.data?.status ?? "");
      setSlips((aftercare.data ?? []) as Array<{ exchange_slip: string | null; exchange_instructions: string | null }>);
      const claimed = await supabase.rpc("claim_anniversary_reward");
      if (claimed.data && typeof claimed.data === "object" && (claimed.data as { eligible?: boolean }).eligible) {
        setAnniversary("Anniversary reward: 80 points added for another year with MARS & CO.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [userId]);

  async function gift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { error } = await supabase.rpc("gift_loyalty_points", {
      p_recipient: String(form.get("recipient") || ""),
      p_points: Number(form.get("points") || 0),
    });
    setGiftMessage(error ? error.message : "Points sent.");
  }

  async function updateBox(status: string) {
    await supabase.from("merch_box_subscriptions").update({ status, updated_at: new Date().toISOString() }).eq("user_id", userId);
    setBoxStatus(status);
  }

  return (
    <section className="mt-6 space-y-4">
      {anniversary && <p className="rounded-2xl bg-[#072a4a] p-4 text-sm text-white">{anniversary}</p>}
      {tierModal && (
        <div className="rounded-3xl bg-[#0d5ea8] p-5 text-white">
          <p className="text-xs uppercase tracking-[0.16em] text-[#b9daf0]">Tier unlocked</p>
          <h2 className="mt-2 font-serif text-3xl">{tierModal}</h2>
          <p className="mt-2 text-sm">New MARS Rewards perks are ready on the rewards page.</p>
          <button type="button" onClick={() => setTierModal("")} className="mt-3 text-sm underline">Close</button>
        </div>
      )}
      <div className="rounded-2xl bg-white p-5 text-sm">
        <p>Store credit: {formatPriceGhs(credit)}</p>
        <p className="mt-2">Collector badges</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {badges.map((badge) => (
            <span key={badge} className="rounded-full bg-[#e8f4fc] px-3 py-1 text-xs">{BADGE_LABELS[badge] || badge}</span>
          ))}
          {badges.length === 0 && <span>Badges appear after paid Ghana orders.</span>}
        </div>
      </div>
      {perks.length > 0 && (
        <div className="rounded-2xl bg-white p-5 text-sm">
          <h2 className="font-serif text-xl">Unlocked digital perks</h2>
          <ul className="mt-2 space-y-2">{perks.map((perk) => <li key={perk.title}>{perk.title}: {perk.payload}</li>)}</ul>
        </div>
      )}
      <form onSubmit={(event) => void gift(event)} className="rounded-2xl bg-white p-5 text-sm">
        <h2 className="font-serif text-xl">Gift points to a friend</h2>
        <input name="recipient" required placeholder="Friend email or handle" className="mt-3 w-full rounded-xl border px-4 py-3" />
        <input name="points" type="number" min={10} required placeholder="Points" className="mt-2 w-full rounded-xl border px-4 py-3" />
        <button type="submit" className="mt-3 rounded-full bg-[#0d5ea8] px-4 py-2 text-white">Send points</button>
        {giftMessage && <p className="mt-2">{giftMessage}</p>}
      </form>
      <div className="rounded-2xl bg-white p-5 text-sm">
        <h2 className="font-serif text-xl">Merch box</h2>
        <p className="mt-2">Status: {boxStatus || "Not subscribed"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/merch-box" className="underline">Manage signup</Link>
          <button type="button" onClick={() => void updateBox("paused")} className="underline">Pause</button>
          <button type="button" onClick={() => void updateBox("skipped")} className="underline">Skip this month</button>
          <button type="button" onClick={() => void updateBox("active")} className="underline">Resume</button>
        </div>
      </div>
      <label className="flex items-center gap-2 rounded-2xl bg-white p-5 text-sm">
        <input
          type="checkbox"
          checked={sms}
          onChange={(event) => {
            setSms(event.target.checked);
            void supabase.from("profiles").update({ sms_opt_in: event.target.checked }).eq("id", userId);
          }}
        />
        SMS fallback if WhatsApp shipping updates cannot be delivered
      </label>
      {slips.filter((slip) => slip.exchange_slip).map((slip) => (
        <article key={slip.exchange_slip} className="rounded-2xl bg-white p-5 text-sm">
          <h2 className="font-serif text-xl">Exchange slip {slip.exchange_slip}</h2>
          <pre className="mt-2 whitespace-pre-wrap font-sans">{slip.exchange_instructions}</pre>
          <button type="button" onClick={() => window.print()} className="mt-3 underline">Print slip</button>
        </article>
      ))}
      <p className="text-sm"><Link href="/creator" className="underline">Open creator analytics</Link></p>
    </section>
  );
}
