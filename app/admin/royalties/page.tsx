"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { downloadCsv, toCsv } from "@/lib/csv";
import { formatPriceGhs } from "@/lib/format-price";
import { qrImageUrl } from "@/lib/wave3";
import { isMissingRelationError } from "@/lib/schema-fallback";

type Royalty = {
  id: string;
  artist_id: string;
  order_id: string;
  royalty_amount: number;
  split_percent: number;
  status: string;
};

export default function AdminRoyaltiesPage() {
  const [rows, setRows] = useState<Royalty[]>([]);
  const [message, setMessage] = useState("");
  const [tagCode, setTagCode] = useState("");

  useEffect(() => {
    let active = true;
    async function loadRows() {
      const { data, error } = await supabase.from("artist_royalties").select("*").order("created_at", { ascending: false });
      if (!active) return;
      if (error) {
        setMessage(isMissingRelationError(error) ? "Apply the Wave 3 migration to view royalties." : error.message);
        return;
      }
      setRows((data ?? []) as Royalty[]);
    }
    void loadRows();
    return () => {
      active = false;
    };
  }, []);

  async function addSplit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { error } = await supabase.from("artist_collab_splits").insert({
      product_id: String(form.get("productId") || "") || null,
      artist_id: String(form.get("artistId") || ""),
      split_percent: Number(form.get("percent") || 0),
    });
    setMessage(error ? "Could not save that split." : "Collab split saved.");
  }

  async function createTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code") || crypto.randomUUID().slice(0, 8)).toUpperCase();
    const { error } = await supabase.from("authenticity_tags").insert({
      code,
      product_id: String(form.get("productId") || "") || null,
      artist_id: String(form.get("artistId") || "") || null,
      edition_number: Number(form.get("edition") || 0) || null,
      batch_code: String(form.get("batch") || "GH-STUDIO"),
    });
    setTagCode(code);
    setMessage(error ? "Could not create that tag." : `Tag ${code} ready to print.`);
  }

  const totals = new Map<string, number>();
  for (const row of rows) totals.set(row.artist_id, (totals.get(row.artist_id) ?? 0) + Number(row.royalty_amount));

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-5xl space-y-6">
        <h1 className="font-serif text-4xl">Artist royalties</h1>
        {message && <p className="text-sm">{message}</p>}
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              "mars-royalties.csv",
              toCsv([...totals.entries()].map(([artist_id, amount]) => ({ artist_id, amount })))
            )
          }
          className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
        >
          Export payout CSV
        </button>
        <ul className="space-y-2 text-sm">
          {rows.map((row) => (
            <li key={row.id} className="rounded-2xl bg-[#e8f4fc] p-3">
              {row.artist_id} · {formatPriceGhs(Number(row.royalty_amount))} · {row.split_percent}% · {row.status}
            </li>
          ))}
        </ul>
        <form onSubmit={(event) => void addSplit(event)} className="rounded-3xl bg-white p-5 space-y-3">
          <h2 className="font-serif text-2xl">Collab split</h2>
          <input name="productId" placeholder="Product ID" className="w-full rounded-xl border px-4 py-3" />
          <input name="artistId" required placeholder="Artist ID" className="w-full rounded-xl border px-4 py-3" />
          <input name="percent" type="number" min={1} max={100} required placeholder="Split %" className="w-full rounded-xl border px-4 py-3" />
          <button type="submit" className="rounded-full bg-[#072a4a] px-4 py-2 text-sm text-white">Save split</button>
        </form>
        <form onSubmit={(event) => void createTag(event)} className="rounded-3xl bg-white p-5 space-y-3">
          <h2 className="font-serif text-2xl">NFC / QR authenticity tag</h2>
          <input name="code" placeholder="Tag code" className="w-full rounded-xl border px-4 py-3" />
          <input name="productId" placeholder="Product ID" className="w-full rounded-xl border px-4 py-3" />
          <input name="artistId" placeholder="Artist ID" className="w-full rounded-xl border px-4 py-3" />
          <input name="edition" type="number" placeholder="Edition number" className="w-full rounded-xl border px-4 py-3" />
          <input name="batch" placeholder="Batch code" className="w-full rounded-xl border px-4 py-3" />
          <button type="submit" className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">Generate tag</button>
          {tagCode && (
            <div className="print:block">
              <img src={qrImageUrl(`${typeof window !== "undefined" ? window.location.origin : ""}/verify/${tagCode}`)} alt={`QR for ${tagCode}`} className="h-40 w-40" />
              <p className="mt-2 text-sm">/verify/{tagCode}</p>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
