"use client";

import { useEffect, useState } from "react";
import { DisplayPrice } from "@/app/components/display-price";
import { loadMysteryBoxes, type MysteryBox } from "@/lib/wave3";
import { clothingSizes, saveShoppingBag, useShoppingBag } from "@/lib/shopping-bag";
import { hapticAddToBag } from "@/lib/haptic";

export function MysteryBoxPicker() {
  const { items } = useShoppingBag();
  const [boxes, setBoxes] = useState<MysteryBox[]>([]);
  const [size, setSize] = useState("M");
  const [vibe, setVibe] = useState("mixed");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void loadMysteryBoxes().then(setBoxes);
  }, []);

  function addBox(box: MysteryBox) {
    hapticAddToBag();
    saveShoppingBag([
      ...items,
      {
        name: `${box.title} · ${vibe.replace("_", " ")}`,
        priceValue: Number(box.price),
        size,
      },
    ]);
    setNotice(`${box.title} added in size ${size}.`);
  }

  return (
    <section className="mt-10">
      <h2 className="font-serif text-3xl">Mystery box drops</h2>
      <p className="mt-2 text-sm text-[#2f5270]">Fixed GHS price. Pick your size and vibe for a surprise Ghana studio box.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {clothingSizes.map((item) => (
          <button key={item} type="button" onClick={() => setSize(item)} className={`rounded-full px-3 py-1 text-sm ${size === item ? "bg-[#072a4a] text-white" : "bg-white"}`}>
            {item}
          </button>
        ))}
        {["streetwear", "artist_merch", "mixed"].map((item) => (
          <button key={item} type="button" onClick={() => setVibe(item)} className={`rounded-full px-3 py-1 text-sm capitalize ${vibe === item ? "bg-[#0d5ea8] text-white" : "bg-white"}`}>
            {item.replace("_", " ")}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {boxes.map((box) => (
          <article key={box.slug} className="rounded-3xl bg-[#e8f4fc] p-5">
            <h3 className="font-serif text-2xl">{box.title}</h3>
            <p className="mt-2 text-sm text-[#2f5270]">{box.description}</p>
            <p className="mt-3"><DisplayPrice amount={Number(box.price)} /></p>
            <button type="button" onClick={() => addBox(box)} className="mt-4 rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">
              Add mystery box
            </button>
          </article>
        ))}
      </div>
      {notice && <p className="mt-3 text-sm">{notice}</p>}
    </section>
  );
}
