"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  loadLookbookHotspots,
  loadLookbookSlides,
  loadLookbookStories,
  type LookbookHotspot,
  type LookbookSlide,
  type LookbookStory,
} from "@/lib/wave2-data";
import { loadCatalogProduct, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";
import { saveShoppingBag, useShoppingBag } from "@/lib/shopping-bag";

export function LookbookStories({ compact = false }: { compact?: boolean }) {
  const [stories, setStories] = useState<LookbookStory[]>([]);
  const [active, setActive] = useState<LookbookStory | null>(null);
  const [slides, setSlides] = useState<LookbookSlide[]>([]);
  const [index, setIndex] = useState(0);
  const [hotspots, setHotspots] = useState<LookbookHotspot[]>([]);
  const [card, setCard] = useState<CatalogProduct | null>(null);
  const { items } = useShoppingBag();

  useEffect(() => {
    void loadLookbookStories().then(setStories);
  }, []);

  async function openStory(story: LookbookStory) {
    const nextSlides = await loadLookbookSlides(story.id);
    setActive(story);
    setSlides(nextSlides);
    setIndex(0);
    setHotspots(await loadLookbookHotspots(nextSlides.map((slide) => slide.id)));
  }

  const slide = slides[index];
  const slideHotspots = hotspots.filter((hotspot) => hotspot.slide_id === slide?.id);

  return (
    <section className={compact ? "" : "mt-8"}>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {stories.map((story) => (
          <button
            key={story.id}
            type="button"
            onClick={() => void openStory(story)}
            className="w-24 shrink-0 text-center"
          >
            <span className="mx-auto block h-20 w-20 overflow-hidden rounded-full border-2 border-[#0d5ea8] p-0.5">
              <img src={story.cover_url || "/hero/campaign.PNG"} alt="" className="h-full w-full rounded-full object-cover" />
            </span>
            <span className="mt-2 block text-xs">{story.title}</span>
          </button>
        ))}
      </div>

      {active && slide && (
        <div className="fixed inset-0 z-50 bg-[#041526]/90 p-4 text-white">
          <div className="mx-auto flex h-full max-w-md flex-col">
            <div className="flex items-center justify-between">
              <p className="font-serif text-xl">{active.title}</p>
              <button type="button" aria-label="Close lookbook story" onClick={() => setActive(null)}>
                Close
              </button>
            </div>
            <div className="relative mt-4 flex-1 overflow-hidden rounded-3xl bg-black">
              <img src={slide.image_url} alt={slide.caption} className="h-full w-full object-cover" />
              {slideHotspots.map((hotspot) => (
                <button
                  key={hotspot.id}
                  type="button"
                  aria-label="Shop this look"
                  onClick={() => {
                    void loadCatalogProduct(hotspot.product_id).then(({ product }) => setCard(product));
                  }}
                  className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#0d5ea8]"
                  style={{ left: `${hotspot.x_percent}%`, top: `${hotspot.y_percent}%` }}
                />
              ))}
              <button
                type="button"
                aria-label="Previous story slide"
                className="absolute inset-y-0 left-0 w-1/3"
                onClick={() => setIndex((value) => Math.max(0, value - 1))}
              />
              <button
                type="button"
                aria-label="Next story slide"
                className="absolute inset-y-0 right-0 w-1/3"
                onClick={() => setIndex((value) => Math.min(slides.length - 1, value + 1))}
              />
            </div>
            <p className="mt-3 text-sm text-white/80">{slide.caption}</p>
          </div>
          {card && (
            <div className="absolute inset-x-4 bottom-6 mx-auto max-w-md rounded-2xl bg-white p-4 text-[#06243d]">
              <p className="font-medium">{card.name}</p>
              <p className="text-sm"><DisplayPrice amount={Number(card.price)} /></p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
                  onClick={() => {
                    saveShoppingBag([
                      ...items,
                      {
                        productId: card.id,
                        name: card.name,
                        priceValue: Number(card.price),
                        image: card.image_url ?? undefined,
                        size: "M",
                      },
                    ]);
                    setCard(null);
                  }}
                >
                  Add to bag
                </button>
                <Link href={`/products/${card.id}`} className="rounded-full border px-4 py-2 text-sm">
                  View piece
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
