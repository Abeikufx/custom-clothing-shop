import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  const { reference } = await request.json().catch(() => ({ reference: "" }));
  const paymentReference = String(reference || "").trim();
  if (!paymentReference) {
    return NextResponse.json({ error: "Payment reference is required." }, { status: 400 });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json({ error: "Paystack is not configured." }, { status: 500 });
  }

  const paystackResponse = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(paymentReference)}`,
    { headers: { Authorization: `Bearer ${secretKey}` }, cache: "no-store" }
  );
  const paystackResult = await paystackResponse.json();
  const transaction = paystackResult?.data;
  if (!paystackResponse.ok || transaction?.reference !== paymentReference) {
    return NextResponse.json({ error: "Gift card payment could not be verified." }, { status: 502 });
  }

  const admin = getSupabaseAdmin();
  const { data: card } = await admin
    .from("gift_cards")
    .select("id, amount, payment_reference, payment_status, code")
    .eq("payment_reference", paymentReference)
    .maybeSingle();

  if (!card) {
    return NextResponse.json({ error: "Gift card not found." }, { status: 404 });
  }

  if (transaction.status !== "success") {
    return NextResponse.json({ success: false, pending: transaction.status === "ongoing", code: card.code });
  }

  if (transaction.currency !== "GHS" || Number(transaction.amount) !== Math.round(Number(card.amount) * 100)) {
    return NextResponse.json({ error: "Paid amount does not match the gift card." }, { status: 400 });
  }

  if (card.payment_status !== "paid") {
    await admin
      .from("gift_cards")
      .update({ payment_status: "paid", status: "active" })
      .eq("id", card.id)
      .eq("payment_reference", paymentReference);
  }

  return NextResponse.json({ success: true, code: card.code });
}
