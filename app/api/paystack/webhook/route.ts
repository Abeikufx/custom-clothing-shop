import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  PaystackPaymentError,
  verifyAndUpdatePaystackPayment,
} from "@/lib/paystack-payment";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

async function logWebhook(eventName: string | undefined, reference: string | undefined, payload: unknown, status: "processed" | "failed", errorMessage?: string) {
  try {
    const admin = getSupabaseAdmin();
    await admin.from("webhook_events").insert({
      provider: "paystack",
      event_name: eventName ?? null,
      reference: reference ?? null,
      payload: payload ?? {},
      status,
      error_message: errorMessage ?? null,
      processed_at: new Date().toISOString(),
    });
  } catch {
    // Logging must not block payment verification.
  }
}

type PaystackWebhookEvent = {
  event?: string;
  data?: {
    reference?: string;
  };
};

export async function POST(request: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Paystack is not configured." },
      { status: 500 }
    );
  }

  const signature = request.headers.get("x-paystack-signature");
  const rawBody = await request.text();

  if (!signature) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  const expectedSignature = createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");
  const received = Buffer.from(signature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");

  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: PaystackWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PaystackWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (event.event !== "charge.success") {
    return NextResponse.json({ received: true });
  }

  const reference = String(event.data?.reference || "").trim();
  if (!reference) {
    return NextResponse.json(
      { error: "Payment reference is missing." },
      { status: 400 }
    );
  }

  try {
    if (reference.startsWith("custom-")) {
      const { verifyAndUpdateCustomOrderPayment } = await import("@/lib/paystack-custom-order");
      const customResult = await verifyAndUpdateCustomOrderPayment(reference);
      return NextResponse.json({ received: true, ...customResult });
    }
    if (reference.startsWith("gift-")) {
      const verify = await fetch(`${new URL(request.url).origin}/api/gift-cards/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const result = await verify.json();
      return NextResponse.json({ received: true, ...result }, { status: verify.ok ? 200 : verify.status });
    }
    const result = await verifyAndUpdatePaystackPayment(reference);
    await logWebhook(event.event, reference, event, "processed");
    return NextResponse.json({ received: true, ...result });
  } catch (error) {
    await logWebhook(
      event.event,
      reference,
      event,
      "failed",
      error instanceof Error ? error.message : "Webhook processing failed."
    );
    if (error instanceof PaystackPaymentError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("Could not process Paystack webhook:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
