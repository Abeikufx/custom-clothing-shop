import { supabaseAdmin } from "@/lib/supabase-admin";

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

export async function verifyAndUpdatePaystackPayment(reference: string) {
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
      "This payment is not linked to a valid Adwoa order.",
      400
    );
  }

  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .select("id, total, payment_status, payment_reference")
    .eq("id", orderId)
    .single();

  if (orderError || !order) {
    throw new PaystackPaymentError("Order not found.", 404);
  }

  if (
    order.payment_reference !== reference &&
    !reference.startsWith(`${orderId}-`)
  ) {
    throw new PaystackPaymentError(
      "This payment reference is not linked to the order.",
      409
    );
  }

  if (transaction.status !== "success") {
    if (
      order.payment_status !== "paid" &&
      order.payment_reference === reference
    ) {
      const { error: updateError } = await supabaseAdmin
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", orderId)
        .eq("payment_reference", reference)
        .neq("payment_status", "paid");

      if (updateError) {
        throw new PaystackPaymentError(
          "Payment status could not be updated.",
          500
        );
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
    const { error: updateError } = await supabaseAdmin
      .from("orders")
      .update({ payment_status: "paid", payment_reference: reference })
      .eq("id", orderId)
      .neq("payment_status", "paid");

    if (updateError) {
      throw new PaystackPaymentError(
        "Payment was verified but the order could not be updated.",
        500
      );
    }
  }

  return { success: true, orderId };
}
