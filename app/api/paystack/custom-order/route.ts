import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Sign in to pay an approved quote." }, { status: 401 });
    }

    const body = await request.json();
    const customOrderId = String(body.customOrderId || "").trim();
    const mode = body.mode === "full" ? "full" : "deposit";

    if (!customOrderId) {
      return NextResponse.json({ error: "Custom order ID is required." }, { status: 400 });
    }

    const { data: order, error } = await supabase
      .from("custom_orders")
      .select("id, user_id, quote_amount, proof_status, payment_status, payment_reference, payment_authorization_url, paid_amount, email")
      .eq("id", customOrderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json(
        {
          error: error?.message?.includes("payment_status")
            ? "Apply the Wave 1 migration before paying studio quotes."
            : "Approved quote not found.",
        },
        { status: error ? 503 : 404 }
      );
    }

    if (order.proof_status !== "Approved") {
      return NextResponse.json({ error: "Approve the proof before paying this quote." }, { status: 409 });
    }

    const quoteAmount = Number(order.quote_amount);
    if (!Number.isFinite(quoteAmount) || quoteAmount <= 0) {
      return NextResponse.json({ error: "This quote does not have a payable amount yet." }, { status: 400 });
    }

    if (order.payment_status === "paid") {
      return NextResponse.json({ error: "This quote is already paid." }, { status: 409 });
    }

    if (
      order.payment_status === "pending" &&
      order.payment_reference &&
      order.payment_authorization_url
    ) {
      return NextResponse.json({
        authorizationUrl: order.payment_authorization_url,
        reference: order.payment_reference,
      });
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json({ error: "Paystack is not configured." }, { status: 500 });
    }

    const alreadyPaid = Number(order.paid_amount || 0);
    const chargeAmount =
      mode === "full" || order.payment_status === "deposit_paid"
        ? Math.max(0, quoteAmount - alreadyPaid)
        : Math.round(quoteAmount * 50) / 100;

    if (chargeAmount <= 0) {
      return NextResponse.json({ error: "Nothing left to pay on this quote." }, { status: 409 });
    }

    const callbackUrl =
      process.env.PAYSTACK_CALLBACK_URL ||
      `${new URL(request.url).origin}/payment/verify`;
    const reference = `custom-${order.id}-${randomUUID()}`;

    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email || order.email,
        amount: Math.round(chargeAmount * 100),
        currency: "GHS",
        reference,
        callback_url: callbackUrl,
        metadata: {
          custom_order_id: order.id,
          user_id: user.id,
          payment_mode: mode,
        },
      }),
    });

    const result = await response.json();
    if (
      !response.ok ||
      !result.status ||
      result.data?.reference !== reference ||
      !result.data?.authorization_url
    ) {
      return NextResponse.json(
        { error: result.message || "Paystack could not initialize this payment." },
        { status: 502 }
      );
    }

    const { error: saveError } = await getSupabaseAdmin()
      .from("custom_orders")
      .update({
        payment_status: "pending",
        payment_reference: reference,
        payment_authorization_url: result.data.authorization_url,
      })
      .eq("id", order.id)
      .eq("user_id", user.id);

    if (saveError) {
      return NextResponse.json(
        { error: "Payment was initialized but could not be saved to the quote." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      authorizationUrl: result.data.authorization_url,
      reference,
    });
  } catch (error) {
    console.error("Could not initialize custom quote payment:", error);
    return NextResponse.json({ error: "Payment initialization failed." }, { status: 500 });
  }
}
