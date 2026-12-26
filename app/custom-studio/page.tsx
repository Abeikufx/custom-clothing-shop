"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { StudioPreview } from "@/app/components/studio-preview";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { isMissingRelationError } from "@/lib/schema-fallback";
import {
  DEFAULT_DESIGN,
  GARMENT_COLOURS,
  GARMENTS,
  PLACEMENTS,
  STUDIO_FONTS,
  quoteDesign,
  parseLocalDesigns,
  readLocalDesignsRaw,
  saveLocalDesign,
  subscribeLocalDesigns,
  type StudioDesign,
} from "@/lib/studio";

export default function CustomStudioPage() {
  const [design, setDesign] = useState<StudioDesign>(DEFAULT_DESIGN);
  const [name, setName] = useState("Studio draft");
  const [message, setMessage] = useState("");
  const savedRaw = useSyncExternalStore(subscribeLocalDesigns, readLocalDesignsRaw, () => "[]");
  const saved = useMemo(() => parseLocalDesigns(savedRaw), [savedRaw]);
  const quote = useMemo(() => quoteDesign(design), [design]);

  function update<K extends keyof StudioDesign>(key: K, value: StudioDesign[K]) {
    setDesign((current) => ({ ...current, [key]: value }));
  }

  function onArtwork(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update("artworkDataUrl", String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  async function saveDesign() {
    setMessage("");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      saveLocalDesign(name, design);
      setMessage("Saved on this device. Sign in to keep designs in your account.");
      return;
    }
    const { error } = await supabase.from("custom_designs").insert({
      user_id: user.id,
      name,
      payload: design,
    });
    if (error) {
      saveLocalDesign(name, design);
      setMessage(
        isMissingRelationError(error)
          ? "Saved locally until the studio migration is applied."
          : "Could not save to your account, so a local copy was kept."
      );
      return;
    }
    setMessage("Design saved to your account.");
  }

  async function submitQuote() {
    setMessage("");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setMessage("Sign in to request a quote. Your design can stay saved on this device.");
      return;
    }
    const { error } = await supabase.from("custom_orders").insert({
      user_id: user.id,
      customer_name: user.user_metadata?.name || "Studio customer",
      phone: "pending",
      email: user.email,
      garment_type: design.garment,
      print_placement: design.placement,
      print_text: design.text,
      print_size: "Medium",
      proof_status: "Quote Requested",
      quote_amount: quote.total,
      design_payload: design,
      measurements: design.measurements,
    });
    if (error) {
      setMessage(
        isMissingRelationError(error)
          ? "Quote saved locally. The studio table is not migrated yet."
          : "Could not submit the quote request."
      );
      saveLocalDesign(name, design);
      return;
    }
    setMessage("Quote requested. Track proof status from your dashboard.");
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_1.1fr]">
          <section>
            <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">MARS Custom Studio</p>
            <h1 className="mt-2 font-serif text-4xl">Design your piece</h1>
            <p className="mt-3 text-sm text-[#2f5270]">
              Live preview, artwork, type, colour, placement, and made-to-order measurements.
              Prefer the classic brief? <Link href="/custom-order" className="underline">Open custom orders</Link>.
            </p>
            <div className="mt-6">
              <StudioPreview design={design} />
            </div>
          </section>

          <section className="space-y-4 rounded-3xl bg-[#e8f4fc] p-5 sm:p-6">
            <div className="flex flex-wrap gap-2">
              {GARMENTS.map((garment) => (
                <button
                  key={garment.id}
                  type="button"
                  onClick={() => update("garment", garment.id)}
                  className={`rounded-full px-4 py-2 text-sm ${design.garment === garment.id ? "bg-[#072a4a] text-white" : "bg-white"}`}
                >
                  {garment.label}
                </button>
              ))}
            </div>

            <label
              className="block rounded-2xl border border-dashed border-[#0d5ea8]/40 bg-white p-4 text-sm"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                onArtwork(event.dataTransfer.files?.[0]);
              }}
            >
              Upload artwork
              <input type="file" accept="image/*" className="mt-2 block w-full text-xs" onChange={(event) => onArtwork(event.target.files?.[0])} />
            </label>
            <label className="block text-sm">
              Artwork scale
              <input type="range" min={0.5} max={1.8} step={0.1} value={design.artworkScale} onChange={(event) => update("artworkScale", Number(event.target.value))} className="mt-2 w-full" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">Horizontal
                <input type="range" min={-40} max={40} value={design.artworkX} onChange={(event) => update("artworkX", Number(event.target.value))} className="mt-2 w-full" />
              </label>
              <label className="text-sm">Vertical
                <input type="range" min={-40} max={40} value={design.artworkY} onChange={(event) => update("artworkY", Number(event.target.value))} className="mt-2 w-full" />
              </label>
            </div>

            <label className="block text-sm">
              Custom text
              <input value={design.text} onChange={(event) => update("text", event.target.value)} className="mt-2 w-full rounded-xl border px-4 py-3" placeholder="Name, number, or message" />
            </label>
            <div className="flex flex-wrap gap-2">
              {STUDIO_FONTS.map((font) => (
                <button key={font.id} type="button" onClick={() => update("font", font.id)} className={`rounded-full px-3 py-1.5 text-sm ${design.font === font.id ? "bg-[#0d5ea8] text-white" : "bg-white"}`} style={{ fontFamily: font.family }}>
                  {font.label}
                </button>
              ))}
            </div>

            <div>
              <p className="text-sm">Garment colour</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {GARMENT_COLOURS.map((colour) => (
                  <button key={colour} type="button" aria-label={colour} onClick={() => update("garmentColour", colour)} className={`h-8 w-8 rounded-full border-2 ${design.garmentColour === colour ? "border-[#072a4a]" : "border-white"}`} style={{ background: colour }} />
                ))}
              </div>
            </div>
            <label className="block text-sm">
              Print / text colour
              <input type="color" value={design.printColour} onChange={(event) => update("printColour", event.target.value)} className="mt-2 h-10 w-20" />
            </label>

            <div className="flex flex-wrap gap-2">
              {PLACEMENTS.map((placement) => (
                <button key={placement} type="button" onClick={() => update("placement", placement)} className={`rounded-full px-3 py-1.5 text-xs ${design.placement === placement ? "bg-[#072a4a] text-white" : "bg-white"}`}>
                  {placement}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => update("finish", "print")} className={`rounded-full px-3 py-1.5 text-xs ${design.finish === "print" ? "bg-[#0d5ea8] text-white" : "bg-white"}`}>Print</button>
              <button type="button" onClick={() => update("finish", "embroidery")} className={`rounded-full px-3 py-1.5 text-xs ${design.finish === "embroidery" ? "bg-[#0d5ea8] text-white" : "bg-white"}`}>Embroidery</button>
              <button type="button" onClick={() => update("rush", !design.rush)} className={`rounded-full px-3 py-1.5 text-xs ${design.rush ? "bg-[#0d5ea8] text-white" : "bg-white"}`}>Rush</button>
            </div>
            <label className="block text-sm">
              Quantity
              <input type="number" min={1} max={50} value={design.quantity} onChange={(event) => update("quantity", Number(event.target.value) || 1)} className="mt-2 w-28 rounded-xl border px-3 py-2" />
            </label>

            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Made-to-order measurements</p>
                <button type="button" onClick={() => update("unit", design.unit === "cm" ? "in" : "cm")} className="text-xs underline">
                  Switch to {design.unit === "cm" ? "inches" : "cm"}
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {Object.keys(design.measurements).map((key) => (
                  <input
                    key={key}
                    value={design.measurements[key]}
                    onChange={(event) =>
                      update("measurements", { ...design.measurements, [key]: event.target.value })
                    }
                    placeholder={`${key} (${design.unit})`}
                    className="rounded-xl border px-3 py-2 text-sm"
                  />
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#072a4a] p-4 text-sm text-white">
              <p>Garment {formatPriceGhs(quote.garment)}</p>
              <p>Placement {formatPriceGhs(quote.placement)}</p>
              <p>Finish {formatPriceGhs(quote.finish)}</p>
              <p>Rush {formatPriceGhs(quote.rush)}</p>
              <p className="mt-2 font-semibold">Estimated total {formatPriceGhs(quote.total)}</p>
            </div>

            <input value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border px-4 py-3 text-sm" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void saveDesign()} className="rounded-full bg-white px-5 py-2.5 text-sm">Save design</button>
              <button type="button" onClick={() => void submitQuote()} className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">Request quote</button>
            </div>
            {saved.length > 0 && (
              <div className="text-sm">
                <p className="font-medium">Reload a saved design</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {saved.map((item) => (
                    <button key={item.id} type="button" onClick={() => { setDesign(item.payload); setName(item.name); }} className="rounded-full bg-white px-3 py-1.5 text-xs">
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {message && <p className="text-sm">{message}</p>}
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
