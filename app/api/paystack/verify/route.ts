import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  try {
    const { reference } = await request.json();
    const paymentReference = String(reference || "").trim();

    if (!paymentReference) {
      return NextResponse.json(
        { error: "Payment reference is required." },
        { status: 400 }
      );
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json(
        { error: "Paystack is not configured." },
        { status: 500 }
      );
    }

    const paystackResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(paymentReference)}`,
      {
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
        cache: "no-store",
      }
    );

    const paystackResult = await paystackResponse.json();

    if (!paystackResponse.ok || !paystackResult.status) {
      return NextResponse.json(
        { error: paystackResult.message || "Payment verification failed." },
        { status: 502 }
      );
    }

    const transaction = paystackResult.data;
    const orderId = String(transaction.metadata?.order_id || "");

    if (!orderId) {
      return NextResponse.json(
        { error: "This payment is not linked to an Adwoa order." },
        { status: 400 }
      );
    }

    if (transaction.status !== "success") {
      await supabaseAdmin
        .from("orders")
        .update({
          payment_status: "failed",
          payment_reference: paymentReference,
        })
        .eq("id", orderId);

      return NextResponse.json({
        success: false,
        status: "failed",
        orderId,
      });
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("id, total, payment_status")
      .eq("id", orderId)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    const amountGHS = Number(transaction.amount) / 100;
    const orderTotal = Number(order.total);

    if (Math.abs(amountGHS - orderTotal) > 0.01) {
      return NextResponse.json(
        { error: "Paid amount does not match the order total." },
        { status: 400 }
      );
    }

    if (transaction.currency !== "GHS") {
      return NextResponse.json(
        { error: "Payment currency is not GHS." },
        { status: 400 }
      );
    }

    if (order.payment_status !== "paid") {
      const { error: updateError } = await supabaseAdmin
        .from("orders")
        .update({
          payment_status: "paid",
          payment_reference: paymentReference,
        })
        .eq("id", orderId);

      if (updateError) {
        return NextResponse.json(
          { error: "Payment was verified but the order could not be updated." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      status: "paid",
      orderId,
    });
  } catch (error) {
    console.error("Could not verify Paystack payment:", error);
    return NextResponse.json(
      { error: "Payment verification failed." },
      { status: 500 }
    );
  }
}