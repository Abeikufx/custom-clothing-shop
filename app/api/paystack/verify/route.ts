import { NextResponse } from "next/server";
import {
  PaystackPaymentError,
  verifyAndUpdatePaystackPayment,
} from "@/lib/paystack-payment";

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

    const result = await verifyAndUpdatePaystackPayment(paymentReference);

    return NextResponse.json({
      ...result,
      status: result.success ? "paid" : result.pending ? "pending" : "failed",
    });
  } catch (error) {
    if (error instanceof PaystackPaymentError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("Could not verify Paystack payment:", error);
    return NextResponse.json(
      { error: "Payment verification failed." },
      { status: 500 }
    );
  }
}