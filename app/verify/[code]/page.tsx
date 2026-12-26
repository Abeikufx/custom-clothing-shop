"use client";

import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";

type Result = {
  valid: boolean;
  code?: string;
  edition_number?: number | null;
  batch_code?: string;
  verification_count?: number;
  product_name?: string | null;
  artist_name?: string | null;
};

function VerifyContent() {
  const { code } = useParams<{ code: string }>();
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    void supabase.rpc("verify_authenticity_tag", { p_code: code }).then(({ data }) => {
      setResult((data as Result) ?? { valid: false });
    });
  }, [code]);

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-10 text-[#06243d]">
        <section className="mx-auto max-w-xl rounded-3xl bg-white p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Authenticity</p>
          <h1 className="mt-2 font-serif text-4xl">Verify this garment</h1>
          {!result ? (
            <p className="mt-4 text-sm">Checking tag {code}...</p>
          ) : result.valid ? (
            <div className="mt-4 space-y-2 text-sm">
              <p className="font-medium text-[#0f6a4d]">Authentic MARS & CO. piece</p>
              <p>Code: {result.code}</p>
              <p>Product: {result.product_name || "Studio garment"}</p>
              <p>Artist: {result.artist_name || "MARS studio"}</p>
              <p>Edition: {result.edition_number ?? "Open edition"}</p>
              <p>Batch: {result.batch_code || "GH-STUDIO"}</p>
              <p>Verification count: {result.verification_count}</p>
            </div>
          ) : (
            <p className="mt-4 text-sm">This code is not an active authenticity tag.</p>
          )}
        </section>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<main className="p-8">Checking authenticity...</main>}>
      <VerifyContent />
    </Suspense>
  );
}
