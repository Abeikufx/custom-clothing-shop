import { getSupabaseAdmin } from "@/lib/supabase-admin";

type PaystackVerificationResponse = {
  status: boolean;
  message?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    metadata?: {
      order_id?: string;
    };
  };
};

export class PaystackPaymentError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
    this.name = "PaystackPaymentError";
  }
}

export async function verifyAndUpdatePaystackPayment(
  reference: string
): Promise<{ success: boolean; orderId: string; pending?: boolean }> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new PaystackPaymentError("Paystack is not configured.", 500);
  }

  const paystackResponse = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      cache: "no-store",
    }
  );

  let paystackResult: PaystackVerificationResponse;
  try {
    paystackResult =
      (await paystackResponse.json()) as PaystackVerificationResponse;
  } catch {
    throw new PaystackPaymentError("Paystack returned an invalid response.", 502);
  }

  if (!paystackResponse.ok || !paystackResult.status || !paystackResult.data) {
    throw new PaystackPaymentError(
      paystackResult.message || "Payment verification failed.",
      502
    );
  }

  const transaction = paystackResult.data;
  const orderId = String(transaction.metadata?.order_id || "");

  if (!orderId || transaction.reference !== reference) {
    throw new PaystackPaymentError(
      "This payment is not linked to a valid MARS & CO. order.",
      400
    );
  }

  const { data: order, error: orderError } = await getSupabaseAdmin()
    .from("orders")
    .select("id, total, payment_status, payment_reference, paid_at")
    .eq("id", orderId)
    .single();

  if (orderError || !order) {
    throw new PaystackPaymentError("Order not found.", 404);
  }

  if (order.payment_reference !== reference) {
    throw new PaystackPaymentError(
      "This payment reference is no longer active for the order.",
      409
    );
  }

  if (transaction.status !== "success") {
    if (
      typeof transaction.status !== "string" ||
      !["failed", "abandoned", "reversed"].includes(transaction.status)
    ) {
      return { success: false, pending: true, orderId };
    }

    if (order.payment_status === "paid" && transaction.status === "reversed") {
      const { error: reversalError } = await getSupabaseAdmin()
        .from("orders")
        .update({
          payment_status: "failed",
          payment_authorization_url: null,
        })
        .eq("id", orderId)
        .eq("payment_reference", reference)
        .eq("payment_status", "paid");

      if (reversalError) {
        throw new PaystackPaymentError(
          "Payment reversal could not be recorded.",
          500
        );
      }
    } else if (order.payment_status !== "paid") {
      const { data: failedOrder, error: updateError } = await getSupabaseAdmin()
        .from("orders")
        .update({
          payment_status: "failed",
          payment_authorization_url: null,
        })
        .eq("id", orderId)
        .eq("payment_reference", reference)
        .neq("payment_status", "paid")
        .select("id")
        .maybeSingle();

      if (updateError) {
        throw new PaystackPaymentError(
          "Payment status could not be updated.",
          500
        );
      }

      if (!failedOrder) {
        const { data: currentOrder, error: currentOrderError } =
          await getSupabaseAdmin()
            .from("orders")
            .select("payment_status, payment_reference")
            .eq("id", orderId)
            .maybeSingle();

        if (currentOrderError) {
          throw new PaystackPaymentError(
            "Payment status could not be confirmed.",
            500
          );
        }

        if (
          currentOrder?.payment_status === "paid" &&
          currentOrder.payment_reference === reference
        ) {
          return { success: true, orderId };
        }

        if (currentOrder?.payment_reference !== reference) {
          throw new PaystackPaymentError(
            "This payment reference is no longer active for the order.",
            409
          );
        }
      }
    }

    return { success: false, orderId };
  }

  const amountInPesewas = Math.round(Number(order.total) * 100);
  if (
    !Number.isFinite(amountInPesewas) ||
    Number(transaction.amount) !== amountInPesewas
  ) {
    throw new PaystackPaymentError(
      "Paid amount does not match the order total.",
      400
    );
  }

  if (transaction.currency !== "GHS") {
    throw new PaystackPaymentError("Payment currency is not GHS.", 400);
  }

  if (order.payment_status !== "paid") {
    const { data: updatedOrder, error: updateError } = await getSupabaseAdmin()
      .from("orders")
      .update({
        payment_status: "paid",
        payment_reference: reference,
        payment_authorization_url: null,
        paid_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .eq("payment_reference", reference)
      .neq("payment_status", "paid")
      .select("id")
      .maybeSingle();

    if (updateError) {
      throw new PaystackPaymentError(
        "Payment was verified but the order could not be updated.",
        500
      );
    }

    if (!updatedOrder) {
      const { data: currentOrder, error: currentOrderError } =
        await getSupabaseAdmin()
          .from("orders")
          .select("payment_status, payment_reference")
          .eq("id", orderId)
          .maybeSingle();

      if (currentOrderError) {
        throw new PaystackPaymentError(
          "Payment was verified but the order status could not be confirmed.",
          500
        );
      }

      if (
        currentOrder?.payment_status !== "paid" ||
        currentOrder.payment_reference !== reference
      ) {
        throw new PaystackPaymentError(
          "Payment was verified, but its reference is no longer active for this order.",
          409
        );
      }
    }
  } else if (!order.paid_at) {
    const { error: timestampError } = await getSupabaseAdmin()
      .from("orders")
      .update({ paid_at: new Date().toISOString() })
      .eq("id", orderId)
      .eq("payment_reference", reference)
      .eq("payment_status", "paid")
      .is("paid_at", null);

    if (timestampError) {
      throw new PaystackPaymentError(
        "Payment was verified but its timestamp could not be recorded.",
        500
      );
    }
  }

  try {
    await getSupabaseAdmin().rpc("record_paid_order_wave3", { p_order_id: orderId });
  } catch {
    // Royalties and perks must not block payment confirmation.
  }

  return { success: true, orderId };
}
