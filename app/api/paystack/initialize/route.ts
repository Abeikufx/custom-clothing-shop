import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const body = await request.json();
    const orderId = String(body.orderId || "").trim();
    const guestToken = String(body.guestToken || "").trim();

    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    if (!user && !guestToken) {
      return NextResponse.json(
        { error: "Please sign in or continue as a guest before paying." },
        { status: 401 }
      );
    }

    const orderQuery = user
      ? supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .eq("user_id", user.id)
          .single()
      : Promise.resolve({ data: null, error: null });

    let { data: order, error: orderError } = await orderQuery;

    if (!user && guestToken) {
      const { getSupabaseAdmin } = await import("@/lib/supabase-admin");
      const guestOrder = await getSupabaseAdmin()
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .eq("guest_access_token", guestToken)
        .maybeSingle();
      order = guestOrder.data;
      orderError = guestOrder.error;
    }

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    if (order.payment_method === "bank_transfer") {
      return NextResponse.json(
        { error: "This order is awaiting bank transfer verification." },
        { status: 409 }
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
          email: user?.email || order.guest_email,
          amount: amountInPesewas,
          currency: "GHS",
          reference,
          callback_url: callbackUrl,
          metadata: {
            order_id: orderId,
            user_id: user?.id ?? null,
            guest: !user,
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

    const paymentWriter = user
      ? supabase
      : (await import("@/lib/supabase-admin")).getSupabaseAdmin();

    const { data: paymentDetailsSaved, error: paymentDetailsError } = user
      ? await supabase.rpc("set_order_payment_details", {
          p_order_id: orderId,
          p_payment_reference: reference,
          p_payment_authorization_url: result.data.authorization_url,
        })
      : await paymentWriter
          .from("orders")
          .update({
            payment_reference: reference,
            payment_authorization_url: result.data.authorization_url,
          })
          .eq("id", orderId)
          .eq("guest_access_token", guestToken)
          .eq("payment_status", "pending")
          .select("id")
          .maybeSingle()
          .then((result) => ({
            data: Boolean(result.data),
            error: result.error,
          }));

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
      const reloadClient = user
        ? supabase
        : (await import("@/lib/supabase-admin")).getSupabaseAdmin();
      let reloadQuery = reloadClient
        .from("orders")
        .select("status, payment_status, payment_reference, payment_authorization_url")
        .eq("id", orderId);
      reloadQuery = user
        ? reloadQuery.eq("user_id", user.id)
        : reloadQuery.eq("guest_access_token", guestToken);
      const { data: currentOrder, error: currentOrderError } =
        await reloadQuery.maybeSingle();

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