"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { GHANA_REGIONS } from "@/lib/delivery";
import { isMissingRelationError } from "@/lib/schema-fallback";

type Address = {
  id: string;
  label: string;
  customer_name: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  digital_address: string | null;
  is_default: boolean;
};

export function AddressBook({ userId }: { userId: string }) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("customer_addresses")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error && !isMissingRelationError(error)) setMessage("Could not load addresses.");
    setAddresses((data ?? []) as Address[]);
  }

  useEffect(() => {
    let cancelled = false;
    async function loadAddresses() {
      const { data, error } = await supabase
        .from("customer_addresses")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (cancelled) return;
      if (error && !isMissingRelationError(error)) setMessage("Could not load addresses.");
      setAddresses((data ?? []) as Address[]);
    }
    void loadAddresses();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { error } = await supabase.from("customer_addresses").insert({
      user_id: userId,
      label: String(form.get("label") || "Home"),
      customer_name: String(form.get("customerName") || ""),
      phone: String(form.get("phone") || ""),
      address: String(form.get("address") || ""),
      city: String(form.get("city") || ""),
      region: String(form.get("region") || ""),
      digital_address: String(form.get("digitalAddress") || "") || null,
      is_default: form.get("isDefault") === "on",
    });
    if (error) {
      setMessage(
        isMissingRelationError(error)
          ? "Address book needs the latest store migration."
          : "Could not save that address."
      );
      return;
    }
    event.currentTarget.reset();
    setMessage("Address saved.");
    await load();
  }

  async function remove(id: string) {
    await supabase.from("customer_addresses").delete().eq("id", id);
    await load();
  }

  return (
    <section className="mt-6 space-y-4">
      <form onSubmit={(event) => void save(event)} className="rounded-2xl bg-white p-5">
        <h2 className="font-serif text-2xl">Address book</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="label" placeholder="Label" className="rounded-xl border px-4 py-3 text-sm" />
          <input name="customerName" required placeholder="Full name" className="rounded-xl border px-4 py-3 text-sm" />
          <input name="phone" required placeholder="Phone" className="rounded-xl border px-4 py-3 text-sm" />
          <input name="digitalAddress" placeholder="GhanaPostGPS" className="rounded-xl border px-4 py-3 text-sm" />
          <input name="city" required placeholder="City" className="rounded-xl border px-4 py-3 text-sm" />
          <select name="region" required defaultValue="" className="rounded-xl border px-4 py-3 text-sm">
            <option value="" disabled>Region</option>
            {GHANA_REGIONS.map((region) => (
              <option key={region}>{region}</option>
            ))}
          </select>
        </div>
        <textarea name="address" required placeholder="Street address and landmark" className="mt-3 w-full rounded-xl border px-4 py-3 text-sm" />
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" name="isDefault" /> Default address
        </label>
        <button type="submit" className="mt-4 rounded-full bg-[#0d6e8a] px-5 py-2.5 text-sm text-white">
          Save address
        </button>
        {message && <p className="mt-3 text-sm">{message}</p>}
      </form>
      <ul className="space-y-3">
        {addresses.map((address) => (
          <li key={address.id} className="rounded-2xl bg-white p-4 text-sm">
            <p className="font-medium">{address.label}{address.is_default ? " · Default" : ""}</p>
            <p>{address.customer_name} · {address.phone}</p>
            <p>{address.address}, {address.city}, {address.region}</p>
            {address.digital_address && <p>GhanaPostGPS: {address.digital_address}</p>}
            <button type="button" onClick={() => void remove(address.id)} className="mt-2 underline">
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
