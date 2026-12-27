"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { StudioPreview } from "@/app/components/studio-preview";
import { StudioPreviewStage } from "@/app/components/studio-preview-stage";
import { MeasurementProfiles } from "@/app/components/measurement-profiles";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { isMissingFunctionError, isMissingRelationError } from "@/lib/schema-fallback";
import { exportStudioMockup } from "@/lib/studio-export";
import {
  DEFAULT_DESIGN,
  FABRICS,
  GARMENT_COLOURS,
  GARMENTS,
  PLACEMENTS,
  PRINT_METHODS,
  STARTER_TEMPLATES,
  STUDIO_FONTS,
  STUDIO_SIZES,
  activePlacements,
  clampRotation,
  clampScale,
  normalizeDesign,
  parseLocalDesigns,
  quoteDesign,
  readLocalDesignsRaw,
  saveLocalDesign,
  subscribeLocalDesigns,
  syncLegacyFields,
  type Placement,
  type SideDesign,
  type StudioDesign,
} from "@/lib/studio";

export default function CustomStudioPage() {
  const [design, setDesign] = useState<StudioDesign>(DEFAULT_DESIGN);
  const [name, setName] = useState("Studio draft");
  const [message, setMessage] = useState("");
  const [flip, setFlip] = useState(false);
  const savedRaw = useSyncExternalStore(subscribeLocalDesigns, readLocalDesignsRaw, () => "[]");
  const saved = useMemo(() => parseLocalDesigns(savedRaw), [savedRaw]);
  const quote = useMemo(() => quoteDesign(design), [design]);
  const activeSides = activePlacements(design);
  const side = design.sides[design.placement];

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const reorderId = params.get("reorder");
    const shareToken = params.get("share");
    const stored = window.sessionStorage.getItem("mars-studio-reorder");
    void Promise.resolve().then(() => {
      if (!active || !stored) return;
      try {
        const parsed = JSON.parse(stored) as { name?: string; payload?: Partial<StudioDesign> };
        setDesign(normalizeDesign(parsed.payload));
        if (parsed.name) setName(parsed.name);
        setMessage("Past studio design loaded. Tweak it, then request a new quote.");
      } catch {
        // Ignore a corrupt local reorder snapshot.
      }
      window.sessionStorage.removeItem("mars-studio-reorder");
    });
    if (shareToken) {
      void supabase.rpc("get_shared_design", { p_token: shareToken }).then(({ data }) => {
        if (!active) return;
        const row = Array.isArray(data) ? data[0] : data;
        if (!row?.payload) return;
        setDesign(normalizeDesign(row.payload as Partial<StudioDesign>));
        if (row.name) setName(String(row.name));
        setMessage("Shared design loaded. Customise it, then save or request a quote.");
      });
    }
    if (reorderId) {
      void supabase
        .from("custom_orders")
        .select("garment_type, design_payload")
        .eq("id", reorderId)
        .maybeSingle()
        .then(({ data }) => {
          if (!active || !data?.design_payload) return;
          setDesign(normalizeDesign(data.design_payload as Partial<StudioDesign>));
          setName(`${data.garment_type || "Studio"} reorder`);
          setMessage("Reorder loaded from your past custom order.");
        });
    }
    return () => {
      active = false;
    };
  }, []);

  function update<K extends keyof StudioDesign>(key: K, value: StudioDesign[K]) {
    setDesign((current) => syncLegacyFields({ ...current, [key]: value }));
  }

  function updateSide(patch: Partial<SideDesign>) {
    setDesign((current) =>
      syncLegacyFields({
        ...current,
        sides: {
          ...current.sides,
          [current.placement]: { ...current.sides[current.placement], ...patch },
        },
      })
    );
  }

  function onArtwork(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateSide({ artworkDataUrl: String(reader.result || "") });
    reader.readAsDataURL(file);
  }

  function applyTemplate(id: string) {
    const template = STARTER_TEMPLATES.find((item) => item.id === id);
    if (!template) return;
    setDesign((current) => normalizeDesign({ ...current, ...template.apply(), placement: "Front" }));
    setMessage(`${template.label} loaded. Flip through each side to refine it.`);
  }

  function resetSide() {
    updateSide({
      artworkX: 0,
      artworkY: 0,
      artworkScale: 1,
      artworkRotation: 0,
      textX: 0,
      textY: 28,
      textScale: 1,
      textRotation: 0,
    });
  }

  async function saveDesign() {
    setMessage("");
    const payload = normalizeDesign(design);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      saveLocalDesign(name, payload);
      setMessage("Saved on this device. Sign in to keep designs in your account.");
      return;
    }
    const { error } = await supabase.from("custom_designs").insert({
      user_id: user.id,
      name,
      payload,
    });
    if (error) {
      saveLocalDesign(name, payload);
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
    const payload = normalizeDesign(design);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setMessage("Sign in to request a quote. Your design can stay saved on this device.");
      return;
    }
    const placements = activePlacements(payload);
    const { error } = await supabase.from("custom_orders").insert({
      user_id: user.id,
      customer_name: user.user_metadata?.name || "Studio customer",
      phone: "pending",
      email: user.email,
      garment_type: payload.garment,
      print_placement: placements.join(", ") || payload.placement,
      print_text: placements.map((placement) => payload.sides[placement].text).filter(Boolean).join(" / "),
      print_size: "Medium",
      proof_status: "Quote Requested",
      quote_amount: quote.total,
      design_payload: payload,
      measurements: payload.measurements,
    });
    if (error) {
      setMessage(
        isMissingRelationError(error)
          ? "Quote saved locally. The studio table is not migrated yet."
          : "Could not submit the quote request."
      );
      saveLocalDesign(name, payload);
      return;
    }
    setMessage("Quote requested. Track proof status from your dashboard.");
  }

  async function shareDesign() {
    setMessage("");
    const payload = normalizeDesign(design);
    const { data, error } = await supabase.rpc("create_shared_design", {
      p_name: name,
      p_payload: payload,
    });
    if (error || !data) {
      setMessage(
        isMissingFunctionError(error) || isMissingRelationError(error)
          ? "Share links appear after the v3 studio migration is applied."
          : "Could not create a shareable design link."
      );
      return;
    }
    const url = `${window.location.origin}/custom-studio/share/${data}`;
    try {
      await navigator.clipboard.writeText(url);
      setMessage(`Share link copied: ${url}`);
    } catch {
      setMessage(`Share this design: ${url}`);
    }
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_1.1fr]">
          <section>
            <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">MARS Custom Studio v3</p>
            <h1 className="mt-2 font-serif text-4xl">Design every side</h1>
            <p className="mt-3 text-sm text-[#2f5270]">
              Spin a floating 3D mockup, then switch to 2D Edit for precise placement. Front, back, chest, and sleeves stay in one quote.
              Prefer the classic brief? <Link href="/custom-order" className="underline">Open custom orders</Link>.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {STARTER_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => applyTemplate(template.id)}
                  className="rounded-full bg-white px-3 py-1.5 text-xs"
                >
                  {template.label}
                </button>
              ))}
            </div>
            <div className="mt-6">
              <StudioPreviewStage
                design={design}
                placement={design.placement}
                interactive
                onMove={(target, next) =>
                  updateSide(
                    target === "artwork"
                      ? { artworkX: next.x, artworkY: next.y }
                      : { textX: next.x, textY: next.y }
                  )
                }
              />
            </div>
            <div className="mt-4 mb-16 flex flex-wrap gap-2">
              <button type="button" onClick={() => setFlip((value) => !value)} className="rounded-full bg-[#072a4a] px-4 py-2 text-xs text-white">
                {flip ? "Hide flip preview" : "Flip preview"}
              </button>
              <button
                type="button"
                onClick={() => void exportStudioMockup(design, design.placement)}
                className="rounded-full bg-white px-4 py-2 text-xs"
              >
                Download Mockup PNG
              </button>
            </div>
            {flip && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PLACEMENTS.map((placement) => (
                  <button key={placement} type="button" onClick={() => update("placement", placement)} className="rounded-2xl bg-white p-2 text-left">
                    <StudioPreview design={design} placement={placement} />
                    <p className="mt-1 text-center text-[11px]">{placement}</p>
                  </button>
                ))}
              </div>
            )}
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

            <div className="flex flex-wrap gap-2">
              {PLACEMENTS.map((placement) => (
                <button
                  key={placement}
                  type="button"
                  onClick={() => update("placement", placement as Placement)}
                  className={`rounded-full px-3 py-1.5 text-xs ${design.placement === placement ? "bg-[#072a4a] text-white" : "bg-white"}`}
                >
                  {placement}
                  {activeSides.includes(placement) ? " · on" : ""}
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
              Upload artwork for {design.placement}
              <input type="file" accept="image/*" className="mt-2 block w-full text-xs" onChange={(event) => onArtwork(event.target.files?.[0])} />
            </label>

            <label className="block text-sm">
              Artwork scale ({Math.round(side.artworkScale * 100)}%)
              <input type="range" min={0.5} max={1.8} step={0.05} value={side.artworkScale} onChange={(event) => updateSide({ artworkScale: clampScale(Number(event.target.value)) })} className="mt-2 w-full" />
            </label>
            <label className="block text-sm">
              Artwork rotation ({side.artworkRotation}°)
              <input type="range" min={-45} max={45} step={1} value={side.artworkRotation} onChange={(event) => updateSide({ artworkRotation: clampRotation(Number(event.target.value)) })} className="mt-2 w-full" />
            </label>
            <label className="block text-sm">
              Custom text
              <input value={side.text} onChange={(event) => updateSide({ text: event.target.value })} className="mt-2 w-full rounded-xl border px-4 py-3" placeholder="Name, number, or message" />
            </label>
            <label className="block text-sm">
              Text scale ({Math.round(side.textScale * 100)}%)
              <input type="range" min={0.5} max={1.8} step={0.05} value={side.textScale} onChange={(event) => updateSide({ textScale: clampScale(Number(event.target.value)) })} className="mt-2 w-full" />
            </label>
            <label className="block text-sm">
              Text rotation ({side.textRotation}°)
              <input type="range" min={-45} max={45} step={1} value={side.textRotation} onChange={(event) => updateSide({ textRotation: clampRotation(Number(event.target.value)) })} className="mt-2 w-full" />
            </label>
            <button type="button" onClick={resetSide} className="rounded-full bg-white px-4 py-2 text-xs">
              Center / Reset
            </button>

            <div className="flex flex-wrap gap-2">
              {STUDIO_FONTS.map((font) => (
                <button key={font.id} type="button" onClick={() => updateSide({ font: font.id })} className={`rounded-full px-3 py-1.5 text-sm ${side.font === font.id ? "bg-[#0d5ea8] text-white" : "bg-white"}`} style={{ fontFamily: font.family }}>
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
              <span className="mt-2 flex items-center gap-3">
                <span className="inline-flex h-11 w-16 overflow-hidden rounded-xl border border-[#0d6e8a]/40 bg-white p-1 shadow-sm">
                  <input
                    type="color"
                    value={side.printColour}
                    onChange={(event) => updateSide({ printColour: event.target.value })}
                    className="h-full w-full cursor-pointer appearance-none rounded-lg border border-[#0d6e8a]/35 bg-transparent p-0"
                  />
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-xs uppercase tracking-[0.12em] text-[#0d6e8a]">
                  {side.printColour}
                </span>
              </span>
            </label>

            <div>
              <p className="text-sm font-medium">Fabric weight</p>
              <div className="mt-2 grid gap-2">
                {FABRICS.map((fabric) => (
                  <button key={fabric.id} type="button" onClick={() => update("fabric", fabric.id)} className={`rounded-xl px-3 py-2 text-left text-sm ${design.fabric === fabric.id ? "bg-[#072a4a] text-white" : "bg-white"}`}>
                    {fabric.label}{fabric.fee ? ` (+${formatPriceGhs(fabric.fee)})` : ""}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium">Print method</p>
              <div className="mt-2 grid gap-2">
                {PRINT_METHODS.map((method) => (
                  <button key={method.id} type="button" onClick={() => update("printMethod", method.id)} className={`rounded-xl px-3 py-2 text-left text-sm ${design.printMethod === method.id ? "bg-[#0d5ea8] text-white" : "bg-white"}`}>
                    {method.label}{method.fee ? ` (+${formatPriceGhs(method.fee)})` : ""}
                  </button>
                ))}
              </div>
            </div>

            <button type="button" onClick={() => update("rush", !design.rush)} className={`rounded-full px-3 py-1.5 text-xs ${design.rush ? "bg-[#0d5ea8] text-white" : "bg-white"}`}>
              Rush production
            </button>

            <div>
              <p className="text-sm font-medium">Size matrix · single or bulk</p>
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
                {STUDIO_SIZES.map((size) => (
                  <label key={size} className="text-center text-xs">
                    {size}
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={design.sizeMatrix[size]}
                      onChange={(event) =>
                        update("sizeMatrix", {
                          ...design.sizeMatrix,
                          [size]: Math.max(0, Number(event.target.value) || 0),
                        })
                      }
                      className="mt-1 w-full rounded-xl border px-2 py-2 text-center"
                    />
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-[#2f5270]">
                {quote.quantity} units
                {quote.discountRate ? ` · ${Math.round(quote.discountRate * 100)}% volume discount` : " · 10+ units unlock 10% off"}
              </p>
            </div>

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
              <div className="mt-3">
                <MeasurementProfiles
                  unit={design.unit}
                  measurements={design.measurements}
                  onLoad={(profile) => {
                    setDesign((current) =>
                      syncLegacyFields({
                        ...current,
                        unit: profile.unit,
                        measurements: { ...current.measurements, ...profile.measurements },
                      })
                    );
                  }}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#072a4a] p-4 text-sm text-white">
              <p>Garment {formatPriceGhs(quote.garment)}</p>
              <p>Active print sides {quote.sides} · placement {formatPriceGhs(quote.placement)}</p>
              <p>Print / finish {formatPriceGhs(quote.finish)}</p>
              <p>Fabric {formatPriceGhs(quote.fabric)}</p>
              <p>Rush {formatPriceGhs(quote.rush)}</p>
              <p>Lead time {quote.leadTime}</p>
              {quote.discount > 0 && <p>Volume discount −{formatPriceGhs(quote.discount)}</p>}
              <p className="mt-2 font-semibold">Estimated total {formatPriceGhs(quote.total)}</p>
            </div>

            <input value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border px-4 py-3 text-sm" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void saveDesign()} className="rounded-full bg-white px-5 py-2.5 text-sm">Save design</button>
              <button type="button" onClick={() => void shareDesign()} className="rounded-full bg-white px-5 py-2.5 text-sm">Share Design Link</button>
              <button type="button" onClick={() => void submitQuote()} className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">Request quote</button>
            </div>
            {saved.length > 0 && (
              <div className="text-sm">
                <p className="font-medium">Reload a saved design</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {saved.map((item) => (
                    <button key={item.id} type="button" onClick={() => { setDesign(normalizeDesign(item.payload)); setName(item.name); }} className="rounded-full bg-white px-3 py-1.5 text-xs">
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
