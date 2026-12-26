"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Qa = { id: string; question: string; answer: string | null };

export function DropQaAdmin() {
  const [rows, setRows] = useState<Qa[]>([]);

  async function load() {
    const { data } = await supabase.from("drop_qa_messages").select("id, question, answer").order("created_at", { ascending: false });
    setRows((data ?? []) as Qa[]);
  }

  useEffect(() => {
    let active = true;
    async function loadRows() {
      const { data } = await supabase.from("drop_qa_messages").select("id, question, answer").order("created_at", { ascending: false });
      if (active) setRows((data ?? []) as Qa[]);
    }
    void loadRows();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mt-8 rounded-3xl bg-[#e8f4fc] p-5">
      <h2 className="font-serif text-2xl">Drop Q&A answers</h2>
      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-2xl bg-white p-4 text-sm">
            <p>{row.question}</p>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const answer = String(new FormData(event.currentTarget).get("answer") || "");
                void supabase.from("drop_qa_messages").update({ answer, answered_at: new Date().toISOString() }).eq("id", row.id).then(() => load());
              }}
            >
              <input name="answer" defaultValue={row.answer ?? ""} className="min-w-0 flex-1 rounded-xl border px-3 py-2" />
              <button type="submit" className="rounded-full bg-[#0d5ea8] px-3 py-2 text-white">Answer</button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
