"use client";

import { useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

const STEPS = ["pending", "processing", "ready", "shipped", "delivered"];

export function OrderProgress({ status }: { status: string }) {
  if (status === "cancelled") {
    return <p className="mt-3 text-sm text-red-700">This order was cancelled.</p>;
  }
  const current = STEPS.indexOf(status);
  return (
    <ol className="mt-4 grid grid-cols-5 gap-1">
      {STEPS.map((step, i) => (
        <li key={step} className="text-center">
          <span className={"block h-2 rounded-full " + (i <= current ? "bg-[#0d5ea8]" : "bg-[#c5e3f5]")} />
          <span className={"mt-1 block text-[10px] capitalize " + (i === current ? "font-semibold" : "text-[#3a5d78]")}>
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function ProfileName({ current, email, onSaved }: { current: string; email?: string; onSaved: (user: User) => void }) {
  const [name, setName] = useState(current);
  const [message, setMessage] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setMessage("Enter your name.");
    const { data, error } = await supabase.auth.updateUser({ data: { name: trimmed } });
    if (error) return setMessage(error.message);
    onSaved(data.user);
    setMessage("Name saved.");
  }

  return (
    <form onSubmit={save} className="mt-6 rounded-2xl bg-[#e8f4fc] p-6 sm:p-8">
      <h2 className="font-serif text-2xl">Your profile</h2>
      <p className="mt-2 text-sm text-[#2f5270]">{email}</p>
      <label className="mt-4 block text-sm">
        Your name
        <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className="mt-2 block w-full max-w-sm rounded-xl border border-[#8fb6d4] bg-white px-4 py-3" />
      </label>
      <button type="submit" className="mt-4 rounded-full bg-[#0d5ea8] px-6 py-3 text-sm text-white">Save name</button>
      {message && <p className="mt-3 text-sm">{message}</p>}
    </form>
  );
}
