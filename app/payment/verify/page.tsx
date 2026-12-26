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

    async function verifyPayment() {
      try {
        const response = await fetch("/api/paystack/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reference }),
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
    <main className="min-h-screen bg-[#f7f3eb] px-6 py-12 text-[#29251f]">
      <section className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center sm:p-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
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
            className="rounded-full bg-[#343d30] px-6 py-3 text-sm text-white"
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
          <main className="min-h-screen bg-[#f7f3eb] p-8 text-[#29251f]">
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