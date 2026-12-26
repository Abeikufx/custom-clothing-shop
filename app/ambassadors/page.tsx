"use client";

import { useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";

type Row = { code: string; name: string; campus: string; referrals: number; revenue: number };

export default function AmbassadorsPage() {
  const [rows, setRows] = useState<Row[]>([
    { code: "UGLEGON", name: "Legon studio ambassador", campus: "University of Ghana", referrals: 0, revenue: 0 },
    { code: "KNUST", name: "Kumasi campus ambassador", campus: "KNUST", referrals: 0, revenue: 0 },
  ]);

  useEffect(() => {
    void supabase.rpc("campus_rep_leaderboard").then(({ data }) => {
      if (Array.isArray(data) && data.length) setRows(data as Row[]);
    });
  }, []);

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-10 text-[#06243d]">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Campus reps</p>
          <h1 className="mt-2 font-serif text-4xl">Referral leaderboard</h1>
          <ol className="mt-6 space-y-3">
            {rows.map((row, index) => (
              <li key={row.code} className="rounded-2xl bg-[#e8f4fc] p-4 text-sm">
                <p className="font-medium">{index + 1}. {row.name}</p>
                <p className="text-[#2f5270]">{row.campus} · {row.code}</p>
                <p>{row.referrals} paid referrals · {formatPriceGhs(Number(row.revenue))}</p>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
