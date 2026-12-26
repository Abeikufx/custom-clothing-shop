"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";

type Code = {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  expires_at: string | null;
  starts_at?: string | null;
  max_uses: number | null;
  active: boolean;
};

const field = "rounded-xl border border-[#8fb6d4] bg-[#e8f4fc] px-4 py-3 text-sm";

export default function DiscountsPage() {
  const [codes, setCodes] = useState<Code[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("discount_codes")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setMessage(error.message);
    else setCodes(data as Code[]);
  }

  useEffect(() => {
    let active = true;

    async function loadCodes() {
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) setMessage(error.message);
      else setCodes(data as Code[]);
    }

    void loadCodes();
    return () => {
      active = false;
    };
  }, []);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const expiry = String(data.get("expiry") || "");
    const starts = String(data.get("starts") || "");

    const payload = {
      code: String(data.get("code")).trim().toUpperCase(),
      kind: String(data.get("kind")),
      value: Number(data.get("value")),
      expires_at: expiry ? expiry + "T23:59:59Z" : null,
      starts_at: starts ? starts + "T00:00:00Z" : null,
      max_uses: Number(data.get("maxUses")) || null,
    };
    let { error } = await supabase.from("discount_codes").insert(payload);
    if (error && /starts_at/i.test(error.message)) {
      ({ error } = await supabase.from("discount_codes").insert({
        code: payload.code,
        kind: payload.kind,
        value: payload.value,
        expires_at: payload.expires_at,
        max_uses: payload.max_uses,
      }));
    }

    if (error) return setMessage(error.message);
    form.reset();
    setMessage("Code created.");
    await load();
  }

  async function toggle(item: Code) {
    const { error } = await supabase
      .from("discount_codes")
      .update({ active: !item.active })
      .eq("code", item.code);
    if (error) return setMessage(error.message);
    await load();
  }

  return (
    <main className="sea-page min-h-screen bg-[#d7eefb] px-6 py-8 text-[#06243d]">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-serif text-4xl">Discount codes</h1>

        <form onSubmit={create} className="mt-6 grid gap-4 rounded-2xl bg-[#e8f4fc] p-6 sm:grid-cols-2">
          <input name="code" required placeholder="Code, e.g. WELCOME10" className={field} />
          <select name="kind" className={field}>
            <option value="percent">Percentage off (%)</option>
            <option value="fixed">Fixed amount off (GHS)</option>
          </select>
          <input name="value" required type="number" min="0.01" step="0.01" placeholder="Amount, e.g. 10" className={field} />
          <input name="maxUses" type="number" min="1" step="1" placeholder="Max uses (optional)" className={field} />
          <label className="text-sm">
            Start date (optional)
            <input name="starts" type="date" className={field + " mt-1 block w-full"} />
          </label>
          <label className="text-sm">
            Expiry date (optional)
            <input name="expiry" type="date" className={field + " mt-1 block w-full"} />
          </label>
          <button type="submit" className="self-end rounded-full bg-[#0d5ea8] px-6 py-3 text-sm text-white">
            Create code
          </button>
        </form>

        {message && <p className="mt-4 text-sm">{message}</p>}

        <ul className="mt-6 space-y-3">
          {codes.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-4 rounded-2xl bg-[#e8f4fc] p-5">
              <div>
                <p className="font-mono font-semibold">{c.code}</p>
                <p className="text-sm text-[#2f5270]">
                  {c.kind === "percent" ? c.value + "% off" : formatPriceGhs(Number(c.value)) + " off"}
                  {c.max_uses ? " | max " + c.max_uses + " uses" : ""}
                  {c.expires_at ? " | until " + c.expires_at.slice(0, 10) : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = window.prompt("Update discount value", String(c.value));
                    if (!next) return;
                    void supabase.from("discount_codes").update({ value: Number(next) }).eq("code", c.code).then(() => load());
                  }}
                  className="rounded-full border border-black/20 px-4 py-2 text-sm"
                >
                  Edit
                </button>
                <button type="button" onClick={() => void toggle(c)} className="rounded-full border border-black/20 px-4 py-2 text-sm">
                  {c.active ? "Switch off" : "Switch on"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
