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
  const [scan, setScan] = useState<Array<{ source_type: string; source_id: string; url: string; issue: string }>>([]);
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);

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
        <section className="mt-6 rounded-2xl bg-white p-5">
          <h2 className="font-serif text-2xl">Broken image monitor</h2>
          <button
            type="button"
            className="mt-3 rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
            onClick={() => {
              void (async () => {
                const [products, artists, lookbooks] = await Promise.all([
                  supabase.from("products").select("id, name, image_url, is_active").eq("is_active", true),
                  supabase.from("artists").select("id, name, image_url"),
                  supabase.from("lookbook_stories").select("id, title, cover_url"),
                ]);
                const issues: Array<{ source_type: string; source_id: string; url: string; issue: string }> = [];
                for (const product of products.data ?? []) {
                  if (!product.image_url) issues.push({ source_type: "product", source_id: product.id, url: "", issue: `${product.name} has no image` });
                }
                for (const artist of artists.data ?? []) {
                  if (!artist.image_url) issues.push({ source_type: "artist", source_id: artist.id, url: "", issue: `${artist.name} has no image` });
                }
                for (const story of lookbooks.data ?? []) {
                  if (!story.cover_url) issues.push({ source_type: "lookbook", source_id: story.id, url: "", issue: `${story.title} has no cover` });
                }
                setScan(issues);
                if (issues.length) await supabase.from("image_scan_reports").insert(issues);
              })();
            }}
          >
            Scan catalog images
          </button>
          <ul className="mt-3 space-y-1 text-sm">
            {scan.map((item) => <li key={`${item.source_type}-${item.source_id}`}>{item.issue}</li>)}
            {scan.length === 0 && <li>No missing images reported in the last scan.</li>}
          </ul>
        </section>
        <section className="mt-6 rounded-2xl bg-[#e8f4fc] p-5">
          <h2 className="font-serif text-2xl">Backup health</h2>
          <button
            type="button"
            className="mt-3 rounded-full bg-[#072a4a] px-4 py-2 text-sm text-white"
            onClick={() => {
              void supabase.rpc("backup_health_snapshot").then(({ data, error }) => {
                setHealth((data as Record<string, unknown>) ?? { error: error?.message || "Apply Wave 3 migration." });
              });
            }}
          >
            Check backup readiness
          </button>
          {health && (
            <ul className="mt-3 space-y-1 text-sm">
              {Object.entries(health).map(([key, value]) => <li key={key}>{key}: {String(value)}</li>)}
              <li>Checklist: migrations applied, RLS on, Paystack webhook verified, CSV export available.</li>
            </ul>
          )}
        </section>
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
