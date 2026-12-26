"use client";

import { FormEvent, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

type RequestRow = {
  id: string;
  request_type: string;
  status: string;
  reason: string;
  created_at: string;
};

export default function ReturnsPortalPage() {
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [message, setMessage] = useState("");
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      setSignedIn(Boolean(user));
      if (!user) return;
      const { data, error } = await supabase
        .from("aftercare_requests")
        .select("id, request_type, status, reason, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error && !isMissingRelationError(error)) setMessage(error.message);
      setRequests((data ?? []) as RequestRow[]);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const form = new FormData(event.currentTarget);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setMessage("Sign in to submit an aftercare request.");
      return;
    }
    const { error } = await supabase.from("aftercare_requests").insert({
      user_id: user.id,
      order_id: String(form.get("orderId") || "") || null,
      request_type: String(form.get("requestType") || "return"),
      reason: String(form.get("reason") || "").trim(),
    });
    if (error) {
      setMessage(
        isMissingRelationError(error)
          ? "The aftercare portal needs the latest store migration."
          : "Could not submit that request."
      );
      return;
    }
    setMessage("Request submitted. We will update the status here.");
    event.currentTarget.reset();
    const { data } = await supabase
      .from("aftercare_requests")
      .select("id, request_type, status, reason, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setRequests((data ?? []) as RequestRow[]);
  }

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen px-4 py-10">
        <section className="mx-auto max-w-2xl rounded-3xl bg-white p-6 sm:p-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">Aftercare</p>
          <h1 className="mt-2 font-serif text-4xl">Returns, refunds & exchanges</h1>
          <p className="mt-3 text-sm leading-6 text-[#4d6a78]">
            Request a return, refund, size exchange, or cancellation. Custom commissions follow a separate studio review.
          </p>
          {!signedIn && (
            <p className="mt-4 text-sm">
              <a href="/account?next=/returns" className="underline">Sign in</a> to submit and track a request.
            </p>
          )}
          <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
            <label className="block text-sm">
              Order number
              <input name="orderId" className="mt-2 w-full rounded-xl border px-4 py-3" />
            </label>
            <label className="block text-sm">
              Request type
              <select name="requestType" className="mt-2 w-full rounded-xl border px-4 py-3">
                <option value="return">Return</option>
                <option value="refund">Refund</option>
                <option value="exchange">Size exchange</option>
                <option value="cancel">Order cancellation</option>
              </select>
            </label>
            <label className="block text-sm">
              Reason
              <textarea name="reason" required rows={4} className="mt-2 w-full rounded-xl border px-4 py-3" />
            </label>
            <button type="submit" className="rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white">
              Submit request
            </button>
          </form>
          {message && <p className="mt-4 text-sm">{message}</p>}
          <ul className="mt-8 space-y-3">
            {requests.map((request) => (
              <li key={request.id} className="rounded-2xl bg-[#eef6f9] p-4 text-sm">
                <p className="font-medium capitalize">{request.request_type} · {request.status.replace("_", " ")}</p>
                <p className="mt-1 text-[#4d6a78]">{request.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <StorefrontFooter />
    </>
  );
}
