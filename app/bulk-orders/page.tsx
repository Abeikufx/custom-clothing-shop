"use client";

import { FormEvent, useMemo, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { DisplayPrice } from "@/app/components/display-price";
import { FABRICS, GARMENTS, PRINT_METHODS } from "@/lib/studio";
import { BULK_CAMPUSES, quoteBulkOrder } from "@/lib/bulk";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";
import { whatsappHref } from "@/lib/store-contact";

export default function BulkOrdersPage() {
  const [garment, setGarment] = useState<(typeof GARMENTS)[number]["id"]>("tee");
  const [fabric, setFabric] = useState<(typeof FABRICS)[number]["id"]>("heavy");
  const [printMethod, setPrintMethod] = useState<(typeof PRINT_METHODS)[number]["id"]>("screen");
  const [quantity, setQuantity] = useState(24);
  const [message, setMessage] = useState("");
  const quote = useMemo(
    () => quoteBulkOrder({ garment, fabric, printMethod, quantity }),
    [fabric, garment, printMethod, quantity]
  );

  const garmentLabel = GARMENTS.find((item) => item.id === garment)?.label ?? "Tee";
  const fabricLabel = FABRICS.find((item) => item.id === fabric)?.label ?? "";
  const methodLabel = PRINT_METHODS.find((item) => item.id === printMethod)?.label ?? "";

  function whatsappMessage(form?: FormData) {
    const organisation = String(form?.get("organisation") || "our group");
    return `Hi MARS & CO., we need a bulk quote for ${quantity} ${garmentLabel} pieces (${fabricLabel}, ${methodLabel}) for ${organisation}. Estimated total GHS ${quote.total.toFixed(2)}.`;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const form = new FormData(event.currentTarget);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const payload = {
      user_id: user?.id ?? null,
      organisation: String(form.get("organisation") || "").trim(),
      contact_name: String(form.get("contactName") || "").trim(),
      phone: String(form.get("phone") || "").trim(),
      email: String(form.get("email") || "").trim() || user?.email || null,
      campus: String(form.get("campus") || "").trim(),
      garment_type: garment,
      fabric,
      print_method: printMethod,
      quantity,
      unit_price: quote.unit,
      discount_rate: quote.discountRate,
      estimated_total: quote.total,
      notes: String(form.get("notes") || "").trim(),
    };
    const { error } = await supabase.from("bulk_quotes").insert(payload);
    if (error) {
      setMessage(
        isMissingRelationError(error)
          ? "Quote saved on WhatsApp until the bulk orders migration is applied."
          : "Could not save the quote. Send it on WhatsApp and we will pick it up."
      );
      return;
    }
    setMessage("Bulk quote received. The studio will confirm sizes, print, and dispatch.");
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">Campus & event runs</p>
          <h1 className="mt-2 font-serif text-4xl">Bulk orders for halls, churches, and crews</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#2f5270]">
            Price a Legon, KNUST, or UCC hall drop, a church anniversary, a concert merch run, or a corporate team kit.
            Central Region delivery stays GHS 0, with Ghana-wide dispatch after that.
          </p>

          <section className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-3xl bg-[#e8f4fc] p-5 sm:p-6">
              <p className="text-sm font-medium">Instant GHS volume calculator</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {GARMENTS.filter((item) => item.id !== "cap" && item.id !== "tote").map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setGarment(item.id)}
                    className={`rounded-full px-4 py-2 text-sm ${garment === item.id ? "bg-[#072a4a] text-white" : "bg-white"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="mt-4 grid gap-2">
                {FABRICS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFabric(item.id)}
                    className={`rounded-xl px-3 py-2 text-left text-sm ${fabric === item.id ? "bg-[#072a4a] text-white" : "bg-white"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="mt-4 grid gap-2">
                {PRINT_METHODS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPrintMethod(item.id)}
                    className={`rounded-xl px-3 py-2 text-left text-sm ${printMethod === item.id ? "bg-[#0d5ea8] text-white" : "bg-white"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <label className="mt-4 block text-sm">
                Quantity ({quantity})
                <input
                  type="range"
                  min={10}
                  max={150}
                  value={quantity}
                  onChange={(event) => setQuantity(Number(event.target.value))}
                  className="mt-2 w-full"
                />
              </label>
              <div className="mt-4 rounded-2xl bg-[#072a4a] p-4 text-sm text-white">
                <p>Unit <DisplayPrice amount={quote.unit} /></p>
                <p>{quote.quantity} units · {(quote.discountRate * 100).toFixed(0)}% volume off</p>
                <p>Subtotal <DisplayPrice amount={quote.subtotal} /></p>
                {quote.discount > 0 && <p>Discount −<DisplayPrice amount={quote.discount} /></p>}
                <p className="mt-2 font-semibold">Estimated total <DisplayPrice amount={quote.total} /></p>
              </div>
              <ul className="mt-4 space-y-1 text-xs text-[#2f5270]">
                <li>10–24 units: 10% off</li>
                <li>25–49 units: 18% off</li>
                <li>50–99 units: 25% off</li>
                <li>100+ units: 32% off</li>
              </ul>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl bg-white p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">Delivery</p>
                <h2 className="mt-2 font-serif text-2xl">Central Region free delivery</h2>
                <p className="mt-2 text-sm text-[#2f5270]">
                  Cape Coast, Elmina, and the rest of Central Region ship at GHS 0. Accra, Kumasi, Takoradi, and nationwide dispatch stay available after the run is approved.
                </p>
              </div>
              <form onSubmit={(event) => void submit(event)} className="space-y-3 rounded-3xl bg-white p-5">
                <p className="font-medium">Request a bulk quote</p>
                <input name="organisation" required placeholder="Hall, church, crew, or company" className="w-full rounded-xl border px-4 py-3 text-sm" />
                <input name="contactName" required placeholder="Contact name" className="w-full rounded-xl border px-4 py-3 text-sm" />
                <input name="phone" required placeholder="Phone / WhatsApp" className="w-full rounded-xl border px-4 py-3 text-sm" />
                <input name="email" type="email" placeholder="Email" className="w-full rounded-xl border px-4 py-3 text-sm" />
                <select name="campus" className="w-full rounded-xl border px-4 py-3 text-sm" defaultValue={BULK_CAMPUSES[0]}>
                  {BULK_CAMPUSES.map((campus) => (
                    <option key={campus}>{campus}</option>
                  ))}
                </select>
                <textarea name="notes" placeholder="Sizes, colours, event date" className="min-h-24 w-full rounded-xl border px-4 py-3 text-sm" />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">
                    Submit quote
                  </button>
                  <a
                    href={whatsappHref(whatsappMessage())}
                    className="rounded-full bg-[#072a4a] px-5 py-2.5 text-sm text-white"
                  >
                    WhatsApp Bulk Quote
                  </a>
                </div>
                {message && <p className="text-sm">{message}</p>}
              </form>
            </div>
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
