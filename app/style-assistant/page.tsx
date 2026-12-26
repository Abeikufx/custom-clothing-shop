"use client";

import { useMemo, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { loadCatalogProducts, inferColour, inferOccasion, type CatalogProduct } from "@/lib/catalog";
import { formatPriceGhs, saveShoppingBag, useShoppingBag, type BagItem } from "@/lib/shopping-bag";

const OCCASIONS = ["Casual", "Party", "Work", "Special Event"];
const VIBES = ["Coastal ease", "Sharp tailoring", "Statement colour", "Matchday"];
const COLOURS = ["navy", "white", "black", "blue", "cream"];
const BUDGETS = [
  { label: "Under GHS 200", max: 200 },
  { label: "GHS 200–400", max: 400 },
  { label: "GHS 400+", max: 2000 },
];

export default function StyleAssistantPage() {
  const [step, setStep] = useState(0);
  const [occasion, setOccasion] = useState("");
  const [vibe, setVibe] = useState("");
  const [colour, setColour] = useState("");
  const [budget, setBudget] = useState(400);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loadingLooks, setLoadingLooks] = useState(false);
  const { items } = useShoppingBag();

  async function finish(nextBudget: number) {
    setBudget(nextBudget);
    setLoadingLooks(true);
    setStep(4);
    setProducts(await loadCatalogProducts({ limit: 40 }));
    setLoadingLooks(false);
  }

  const recommendations = useMemo(() => {
    return products
      .map((product) => {
        let score = 0;
        const productOccasion = inferOccasion(product);
        if (occasion === "Party" && productOccasion === "Parties") score += 3;
        if (occasion === "Special Event" && productOccasion === "Special Events") score += 3;
        if (occasion && productOccasion.toLowerCase().includes(occasion.toLowerCase().split(" ")[0])) score += 2;
        if (colour && inferColour(product).includes(colour)) score += 2;
        if (Number(product.price) <= budget) score += 2;
        if (vibe === "Matchday" && /football/i.test(product.category ?? "")) score += 2;
        return { product, score };
      })
      .filter((row) => Number(row.product.price) <= budget)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [budget, colour, occasion, products, vibe]);

  function add(product: CatalogProduct) {
    const item: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category || "MARS & CO.",
      priceValue: Number(product.price),
      price: formatPriceGhs(Number(product.price)),
      image: product.image_url ?? undefined,
      size: "M",
    };
    saveShoppingBag([...items, item]);
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d]">
        <div className="mx-auto max-w-3xl rounded-3xl bg-[#e8f4fc] p-6 sm:p-10">
          <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">MARS Style Assistant</p>
          <h1 className="mt-2 font-serif text-4xl">Find a look</h1>

          {step === 0 && (
            <Choice title="What is the occasion?" options={OCCASIONS} onPick={(value) => { setOccasion(value); setStep(1); }} />
          )}
          {step === 1 && (
            <Choice title="Which style vibe?" options={VIBES} onPick={(value) => { setVibe(value); setStep(2); }} />
          )}
          {step === 2 && (
            <Choice title="Preferred colour?" options={COLOURS} onPick={(value) => { setColour(value); setStep(3); }} />
          )}
          {step === 3 && (
            <Choice title="Budget range?" options={BUDGETS.map((item) => item.label)} onPick={(value) => {
              const match = BUDGETS.find((item) => item.label === value);
              void finish(match?.max ?? 400);
            }} />
          )}
          {step === 4 && (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-[#2f5270]">
                Recommended for {occasion.toLowerCase()} with a {vibe.toLowerCase()} feel, {colour} tones, and a budget up to {formatPriceGhs(budget)}.
              </p>
              {recommendations.map(({ product }) => (
                <article key={product.id} className="flex gap-4 rounded-2xl bg-white p-4">
                  <img src={product.image_url || "/logo.jpeg"} alt="" className="h-24 w-20 rounded-xl object-cover" />
                  <div className="flex-1">
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm">{formatPriceGhs(Number(product.price))}</p>
                    <p className="mt-1 text-xs text-[#2f5270]">
                      Matches the {inferOccasion(product).toLowerCase()} brief and stays inside your GHS range.
                    </p>
                    <button type="button" onClick={() => add(product)} className="mt-2 rounded-full bg-[#0d5ea8] px-4 py-2 text-xs text-white">
                      Add to bag
                    </button>
                  </div>
                </article>
              ))}
              {loadingLooks && <p className="text-sm">Finding looks from the catalogue…</p>}
              {!loadingLooks && recommendations.length === 0 && <p className="text-sm">No catalogue matches yet. Try a wider budget.</p>}
              <button type="button" onClick={() => setStep(0)} className="text-sm underline">Start again</button>
            </div>
          )}
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}

function Choice({
  title,
  options,
  onPick,
}: {
  title: string;
  options: string[];
  onPick: (value: string) => void;
}) {
  return (
    <div className="mt-6">
      <h2 className="font-serif text-2xl">{title}</h2>
      <div className="mt-4 grid gap-2">
        {options.map((option) => (
          <button key={option} type="button" onClick={() => onPick(option)} className="rounded-2xl bg-white px-4 py-3 text-left text-sm hover:bg-[#d6ebf8]">
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
