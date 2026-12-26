"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

type Flag = {
  id: string;
  order_id: string | null;
  reason: string;
  severity: string;
  status: string;
  created_at: string;
};

export default function AdminSecurityPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("fraud_flags")
      .select("id, order_id, reason, severity, status, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      setMessage(isMissingRelationError(error) ? "Apply the Wave 2 migration to view fraud flags." : error.message);
      return;
    }
    setFlags((data ?? []) as Flag[]);
  }

  useEffect(() => {
    let active = true;
    async function loadFlags() {
      const { data, error } = await supabase
        .from("fraud_flags")
        .select("id, order_id, reason, severity, status, created_at")
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) {
        setMessage(isMissingRelationError(error) ? "Apply the Wave 2 migration to view fraud flags." : error.message);
        return;
      }
      setFlags((data ?? []) as Flag[]);
    }
    void loadFlags();
    return () => {
      active = false;
    };
  }, []);

  async function review(id: string, status: string) {
    await supabase.from("fraud_flags").update({ status }).eq("id", id);
    await load();
  }

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-4xl">Fraud and velocity checks</h1>
        <p className="mt-2 text-sm text-[#2f5270]">
          Flags repeated failed payments, high order velocity, and discount abuse on Ghana checkout.
        </p>
        {message && <p className="mt-3 text-sm">{message}</p>}
        <div className="mt-6 space-y-3">
          {flags.map((flag) => (
            <article key={flag.id} className="rounded-2xl bg-[#e8f4fc] p-4 text-sm">
              <p className="font-medium">{flag.reason}</p>
              <p className="text-xs text-[#2f5270]">{flag.severity} · {flag.status} · {flag.order_id}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => void review(flag.id, "reviewed")} className="underline">Mark reviewed</button>
                <button type="button" onClick={() => void review(flag.id, "cleared")} className="underline">Clear</button>
              </div>
            </article>
          ))}
          {flags.length === 0 && !message && <p>No suspicious patterns flagged yet.</p>}
        </div>
      </div>
    </main>
  );
}
