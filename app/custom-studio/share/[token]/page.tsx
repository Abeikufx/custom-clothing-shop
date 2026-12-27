"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { StudioPreviewStage } from "@/app/components/studio-preview-stage";
import { supabase } from "@/lib/supabase";
import { isMissingFunctionError } from "@/lib/schema-fallback";
import { DEFAULT_DESIGN, normalizeDesign, quoteDesign, type StudioDesign } from "@/lib/studio";
import { formatPriceGhs } from "@/lib/format-price";

function SharedStudioDesignContent() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = String(params.token || "");
  const [design, setDesign] = useState<StudioDesign>(DEFAULT_DESIGN);
  const [name, setName] = useState("Shared studio design");
  const [error, setError] = useState("");
  const quote = quoteDesign(design);

  useEffect(() => {
    if (!token) return;
    void supabase.rpc("get_shared_design", { p_token: token }).then(({ data, error: loadError }) => {
      if (loadError) {
        setError(
          isMissingFunctionError(loadError)
            ? "Shared previews appear after the v3 studio migration."
            : "This share link could not be opened."
        );
        return;
      }
      const row = Array.isArray(data) ? data[0] : data;
      if (!row?.payload) {
        setError("This share link is no longer available.");
        return;
      }
      setDesign(normalizeDesign(row.payload as Partial<StudioDesign>));
      setName(String(row.name || "Shared studio design"));
    });
  }, [token]);

  function customise() {
    window.sessionStorage.setItem(
      "mars-studio-reorder",
      JSON.stringify({ name, payload: design })
    );
    router.push(`/custom-studio?share=${encodeURIComponent(token)}`);
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">Shared 3D preview</p>
            <h1 className="mt-2 font-serif text-4xl">{name}</h1>
            <p className="mt-3 text-sm text-[#2f5270]">
              Inspect the spinning mockup, then customise it or send the same brief to the studio.
            </p>
            <div className="mt-6">
              <StudioPreviewStage design={design} placement={design.placement} readOnly />
            </div>
          </section>
          <section className="space-y-4 rounded-3xl bg-[#e8f4fc] p-6">
            {error ? (
              <p className="text-sm">{error}</p>
            ) : (
              <>
                <p className="text-sm capitalize">{design.garment} · {design.fabric} · {design.printMethod}</p>
                <p className="font-serif text-3xl">{formatPriceGhs(quote.total)}</p>
                <p className="text-sm text-[#2f5270]">{quote.quantity} units · {quote.leadTime}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={customise} className="rounded-full bg-[#072a4a] px-5 py-2.5 text-sm text-white">
                    Customize This
                  </button>
                  <button type="button" onClick={customise} className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">
                    Order
                  </button>
                  <Link href="/custom-studio" className="rounded-full bg-white px-5 py-2.5 text-sm">
                    Open Custom Studio
                  </Link>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function SharedStudioDesignPage() {
  return (
    <Suspense fallback={<main className="min-h-screen p-8 text-sm">Loading shared design…</main>}>
      <SharedStudioDesignContent />
    </Suspense>
  );
}
