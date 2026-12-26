"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AnnouncementBar } from "@/app/components/announcement-bar";
import { HeroVideoBanner } from "@/app/components/hero-video-banner";
import { CategoryShowcaseSection } from "@/app/components/category-showcase-section";
import { FeaturedCollectionsSection } from "@/app/components/featured-collections-section";
import { NewArrivalsSection } from "@/app/components/new-arrivals-section";
import { BestSellersSection } from "@/app/components/best-sellers-section";
import { NewsletterSignupSection } from "@/app/components/newsletter-signup-section";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFaqSection } from "@/app/components/storefront-faq-section";

type HomeProduct = {
  id: string;
  name: string;
  category: string | null;
  price: number;
  image_url: string | null;
  created_at: string | null;
};

export default function Home() {
  const [products, setProducts] = useState<HomeProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      const { data } = await supabase
        .from("products")
        .select("id, name, category, price, image_url, created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(16);

      if (active) {
        setProducts((data ?? []) as HomeProduct[]);
        setLoading(false);
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const arrivalProducts = products.map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    image_url: p.image_url,
    created_at: p.created_at,
    is_published: true,
  }));

  return (
    <>
      <AnnouncementBar />
      <StorefrontHeader />

      <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">
        <HeroVideoBanner
          posterSrc="/hero/campaign.PNG"
          title="MARS & CO."
          subtitle="Elevated streetwear, artist capsules, and bespoke commissions — made in Ghana, shipped with care."
          ctaLabel="Shop Collection"
          ctaHref="/collection"
        />

        {/* Trust strip */}
        <div className="border-b border-black/5 bg-[#eef7ee] px-4 py-2.5 text-[#1b6b29]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] font-semibold sm:justify-between sm:text-xs">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <span>✓ Made in Ghana</span>
              <span className="hidden text-black/20 sm:inline">|</span>
              <span>✓ Nationwide delivery</span>
              <span className="hidden text-black/20 sm:inline">|</span>
              <span>✓ Paystack protected</span>
            </div>
            <a
              href="/delivery-returns"
              className="text-[#1b6b29] underline-offset-2 hover:underline"
            >
              Delivery & returns
            </a>
          </div>
        </div>

        <CategoryShowcaseSection />

        <FeaturedCollectionsSection />

        {loading ? (
          <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-6 h-8 w-48 animate-pulse rounded bg-stone-200" />
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="animate-pulse overflow-hidden rounded-xl border border-neutral-200 bg-white"
                >
                  <div className="aspect-[4/5] w-full bg-stone-200" />
                  <div className="space-y-2 p-3.5">
                    <div className="h-3 w-3/4 rounded bg-stone-200" />
                    <div className="h-3 w-1/2 rounded bg-stone-200" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            <NewArrivalsSection
              products={arrivalProducts}
              limit={8}
              title="New Arrivals"
              viewAllHref="/collection"
            />
            <BestSellersSection
              products={arrivalProducts}
              limit={4}
              title="Best Sellers"
              viewAllHref="/collection"
            />
          </>
        )}

        {/* Brand story strip */}
        <section
          id="story"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500">
                Our Approach
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                Small-batch. Intentional. Rooted in Accra.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-neutral-700 sm:text-base">
                Every piece is designed and produced with care — from heavyweight
                essentials to limited artist capsules and made-to-measure
                commissions. We prioritise fit, fabric, and finish over volume.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="/custom-order"
                  className="rounded-full bg-[#141712] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#f7f3eb] transition hover:bg-[#2f3729]"
                >
                  Start a custom brief
                </a>
                <a
                  href="/collection"
                  className="rounded-full border border-[#141712]/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#141712] transition hover:bg-[#ebe6dc]"
                >
                  Browse collection
                </a>
              </div>
            </div>
            <a
              href="/collection"
              className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-[#ebe6dc] lg:aspect-[5/6]"
            >
              <img
                src="/hero/campaign.PNG"
                alt="MARS & CO. studio work"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
              <p className="absolute bottom-5 left-5 right-5 text-sm font-medium text-white">
                Studio notes from Accra — limited runs, tracked dispatch.
              </p>
            </a>
          </div>
        </section>

        <StorefrontFaqSection />
        <NewsletterSignupSection />
      </main>

      <StorefrontFooter />
    </>
  );
}
