import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { PaystackPaymentError } from "@/lib/paystack-payment";

type PaystackVerificationResponse = {
  status: boolean;
  message?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    metadata?: {
      custom_order_id?: string;
      payment_mode?: string;
    };
  };
};

export async function verifyAndUpdateCustomOrderPayment(
  reference: string
): Promise<{ success: boolean; orderId: string; pending?: boolean; customOrder?: boolean }> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new PaystackPaymentError("Paystack is not configured.", 500);
  }

  const paystackResponse = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: "no-store",
    }
  );

  let paystackResult: PaystackVerificationResponse;
  try {
    paystackResult = (await paystackResponse.json()) as PaystackVerificationResponse;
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
  const customOrderId = String(transaction.metadata?.custom_order_id || "");
  if (!customOrderId || transaction.reference !== reference) {
    throw new PaystackPaymentError(
      "This payment is not linked to a valid MARS & CO. custom quote.",
      400
    );
  }

  const admin = getSupabaseAdmin();
  const { data: order, error } = await admin
    .from("custom_orders")
    .select("id, quote_amount, payment_status, payment_reference, paid_amount, proof_status")
    .eq("id", customOrderId)
    .maybeSingle();

  if (error || !order) {
    throw new PaystackPaymentError("Custom quote not found.", 404);
  }

  if (order.payment_reference !== reference) {
    throw new PaystackPaymentError(
      "This payment reference is no longer active for the quote.",
      409
    );
  }

  if (transaction.status !== "success") {
    if (
      typeof transaction.status !== "string" ||
      !["failed", "abandoned", "reversed"].includes(transaction.status)
    ) {
      return { success: false, pending: true, orderId: customOrderId, customOrder: true };
    }
    if (order.payment_status !== "paid" && order.payment_status !== "deposit_paid") {
      await admin
        .from("custom_orders")
        .update({ payment_status: "failed", payment_authorization_url: null })
        .eq("id", customOrderId)
        .eq("payment_reference", reference);
    }
    return { success: false, orderId: customOrderId, customOrder: true };
  }

  if (transaction.currency !== "GHS") {
    throw new PaystackPaymentError("Payment currency is not GHS.", 400);
  }

  const quoteAmount = Number(order.quote_amount);
  const paidPesewas = Number(transaction.amount);
  const alreadyPaid = Number(order.paid_amount || 0);
  const expectedDeposit = Math.round(quoteAmount * 0.5 * 100);
  const expectedFull = Math.round(quoteAmount * 100);
  const expectedBalance = Math.round((quoteAmount - alreadyPaid) * 100);

  const matchesDeposit = paidPesewas === expectedDeposit;
  const matchesFull = paidPesewas === expectedFull;
  const matchesBalance = alreadyPaid > 0 && paidPesewas === expectedBalance;

  if (!matchesDeposit && !matchesFull && !matchesBalance) {
    throw new PaystackPaymentError("Paid amount does not match the approved quote.", 400);
  }

  const nextPaid = alreadyPaid + paidPesewas / 100;
  const nextStatus = nextPaid + 0.009 >= quoteAmount ? "paid" : "deposit_paid";

  const { error: updateError } = await admin
    .from("custom_orders")
    .update({
      payment_status: nextStatus,
      paid_amount: nextPaid,
      paid_at: new Date().toISOString(),
      payment_authorization_url: null,
    })
    .eq("id", customOrderId)
    .eq("payment_reference", reference);

  if (updateError) {
    throw new PaystackPaymentError(
      "Payment was verified but the quote could not be updated.",
      500
    );
  }

  return { success: true, orderId: customOrderId, customOrder: true };
}
