"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";

function PaymentVerifyContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("Verifying your payment...");

  useEffect(() => {
    if (!reference) {
      return;
    }
    const paymentReference = reference;

    async function verifyPayment() {
      try {
        const response = await fetch("/api/paystack/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reference: paymentReference }),
        });

        const result = await response.json();

        if (!response.ok) {
          setSuccess(false);
          setMessage(
            result.error || "Payment could not be verified successfully."
          );
        } else if (result.pending) {
          setPending(true);
          setMessage(
            "Paystack is still processing this payment. Refresh this page in a moment to check again."
          );
        } else if (!result.success) {
          setSuccess(false);
          setMessage(
            result.error || "Payment could not be verified successfully."
          );
        } else {
          setSuccess(true);
          setMessage("Payment verified successfully.");
          if (result.customOrder) {
            window.location.assign("/dashboard");
          } else if (result.orderId) {
            window.location.assign(
              `/orders/confirmation?order=${encodeURIComponent(result.orderId)}&reference=${encodeURIComponent(paymentReference)}`
            );
          }
        }
      } catch {
        setSuccess(false);
        setMessage("Payment verification failed.");
      } finally {
        setLoading(false);
      }
    }

    void verifyPayment();
  }, [reference]);

  return (
    <>
      <StorefrontHeader showSearch={false} />
    <main className="min-h-screen bg-[#eef6f9] px-6 py-12 text-[#0c2430]">
      <section className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center sm:p-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">
          Payment status
        </p>
        <h1 className="mt-3 font-serif text-4xl">
          {!reference
            ? "Payment not complete"
            : loading
              ? "Checking payment..."
              : pending
                ? "Payment processing"
              : success
                ? "Payment successful"
                : "Payment not complete"}
        </h1>
        <p className="mt-4 text-sm text-stone-600">
          {reference ? message : "Payment reference not found."}
        </p>

        {reference && (
          <p className="mt-4 break-all font-mono text-xs text-stone-500">
            Reference: {reference}
          </p>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {pending && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full border border-black/20 px-6 py-3 text-sm"
            >
              Check payment again
            </button>
          )}
          <Link
            href="/dashboard"
            className="rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white"
          >
            Go to your account
          </Link>
          <Link
            href="/"
            className="rounded-full border border-black/20 px-6 py-3 text-sm"
          >
            Return to shop
          </Link>
        </div>
      </section>
    </main>
      <StorefrontFooter />
    </>
  );
}

export default function PaymentVerifyPage() {
  return (
    <Suspense
      fallback={
        <>
          <StorefrontHeader showSearch={false} />
          <main className="min-h-screen bg-[#eef6f9] p-8 text-[#0c2430]">
            Loading payment status...
          </main>
          <StorefrontFooter />
        </>
      }
    >
      <PaymentVerifyContent />
    </Suspense>
  );
}