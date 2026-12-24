import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in before paying." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const orderId = String(body.orderId || "").trim();

    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(
        "id, user_id, total, status, payment_status, payment_reference, payment_authorization_url"
      )
      .eq("id", orderId)
      .eq("user_id", user.id)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    if (order.status !== "pending" || order.payment_status === "paid") {
      return NextResponse.json(
        { error: "This order is no longer payable." },
        { status: 409 }
      );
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

    if (order.payment_status === "pending" && order.payment_reference) {
      return NextResponse.json(
        { error: "Payment setup is in progress. Please try again shortly." },
        { status: 409 }
      );
    }

    const databaseTotal = Number(order.total);
    if (!Number.isFinite(databaseTotal) || databaseTotal <= 0) {
      return NextResponse.json(
        { error: "This order has an invalid payment total." },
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

    const callbackUrl =
      process.env.PAYSTACK_CALLBACK_URL ||
      `${new URL(request.url).origin}/payment/verify`;

    const amountInPesewas = Math.round(databaseTotal * 100);
    const reference = `${order.id}-${randomUUID()}`;

    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: user.email,
          amount: amountInPesewas,
          currency: "GHS",
          reference,
          callback_url: callbackUrl,
          metadata: {
            order_id: orderId,
            user_id: user.id,
          },
        }),
      }
    );

    const result = await response.json();

    if (
      !response.ok ||
      !result.status ||
      result.data?.reference !== reference ||
      !result.data?.authorization_url
    ) {
      return NextResponse.json(
        {
          error:
            result.message ||
            "Paystack could not initialize this payment.",
        },
        { status: 502 }
      );
    }

    const { data: paymentDetailsSaved, error: paymentDetailsError } =
      await supabase.rpc("set_order_payment_details", {
        p_order_id: orderId,
        p_payment_reference: reference,
        p_payment_authorization_url: result.data.authorization_url,
      });

    if (paymentDetailsError) {
      console.error(
        "Could not save Paystack payment details:",
        paymentDetailsError
      );
      return NextResponse.json(
        { error: "Payment was initialized but could not be saved to the order." },
        { status: 500 }
      );
    }

    if (!paymentDetailsSaved) {
      const { data: currentOrder, error: currentOrderError } = await supabase
        .from("orders")
        .select("status, payment_status, payment_reference, payment_authorization_url")
        .eq("id", orderId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (currentOrderError) {
        console.error(
          "Could not reload order after a payment initialization conflict:",
          currentOrderError
        );
        return NextResponse.json(
          { error: "Could not confirm the active payment attempt." },
          { status: 500 }
        );
      }

      if (
        currentOrder?.status === "pending" &&
        currentOrder.payment_status === "pending" &&
        currentOrder.payment_reference &&
        currentOrder.payment_authorization_url
      ) {
        return NextResponse.json({
          authorizationUrl: currentOrder.payment_authorization_url,
          reference: currentOrder.payment_reference,
        });
      }

      return NextResponse.json(
        { error: "This order is no longer payable." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      authorizationUrl: result.data.authorization_url,
      reference: result.data.reference,
    });
  } catch (error) {
    console.error("Could not initialize Paystack:", error);
    return NextResponse.json(
      { error: "Payment initialization failed." },
      { status: 500 }
    );
  }
}