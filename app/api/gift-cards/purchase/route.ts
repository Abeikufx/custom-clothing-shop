import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { isMissingRelationError } from "@/lib/schema-fallback";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.json({ error: "Sign in to purchase a gift card." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const amount = Number(body?.amount);
  if (!Number.isFinite(amount) || amount < 50) {
    return NextResponse.json({ error: "Choose at least GHS 50." }, { status: 400 });
  }

  const code = `MARS-${randomUUID().slice(0, 8).toUpperCase()}`;
  const admin = getSupabaseAdmin();
  const { data: card, error } = await admin
    .from("gift_cards")
    .insert({
      code,
      amount,
      balance: amount,
      purchaser_email: user.email,
      purchaser_user_id: user.id,
      recipient_name: String(body?.recipientName || "").trim(),
      recipient_email: String(body?.recipientEmail || "").trim(),
      message: String(body?.message || "").trim(),
      status: "pending",
      payment_status: "pending",
    })
    .select("id, code, amount")
    .single();

  if (error || !card) {
    return NextResponse.json(
      {
        error: isMissingRelationError(error)
          ? "Gift cards need the latest store migration."
          : "Could not create the gift card.",
      },
      { status: 500 }
    );
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json({ error: "Paystack is not configured.", card }, { status: 500 });
  }

  const reference = `gift-${card.id}-${randomUUID()}`;
  const callbackUrl = `${new URL(request.url).origin}/gift-cards?reference=${encodeURIComponent(reference)}`;
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: user.email,
      amount: Math.round(amount * 100),
      currency: "GHS",
      reference,
      callback_url: callbackUrl,
      metadata: { gift_card_id: card.id, type: "gift_card" },
    }),
  });
  const result = await response.json();
  if (!response.ok || !result?.data?.authorization_url) {
    return NextResponse.json({ error: result?.message || "Could not start gift card payment." }, { status: 502 });
  }

  await admin
    .from("gift_cards")
    .update({ payment_reference: reference })
    .eq("id", card.id);

  return NextResponse.json({
    authorizationUrl: result.data.authorization_url,
    reference,
    code: card.code,
  });
}
