"use client";

import { useEffect, useMemo, useState } from "react";
import { AnnouncementBar } from "@/app/components/announcement-bar";
import { HeroVideoBanner } from "@/app/components/hero-video-banner";
import { CategoryShowcaseSection } from "@/app/components/category-showcase-section";
import { OccasionShowcaseSection } from "@/app/components/occasion-showcase-section";
import { FeaturedProductSpotlight } from "@/app/components/featured-product-spotlight";
import { NewArrivalsSection } from "@/app/components/new-arrivals-section";
import { BestSellersSection } from "@/app/components/best-sellers-section";
import { NewsletterSignupSection } from "@/app/components/newsletter-signup-section";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFaqSection } from "@/app/components/storefront-faq-section";
import { HomeRecentlyViewed } from "@/app/components/home-recently-viewed";
import { RecommendedProducts } from "@/app/components/recommended-products";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";
import { supabase } from "@/lib/supabase";
import { DEFAULT_HOMEPAGE_SECTIONS, normalizeHomepageSections, sectionVisible, type HomepageSection } from "@/lib/homepage";
import { DEFAULT_CAMPAIGN, type Campaign } from "@/lib/campaign";
import { sessionId } from "@/lib/wave3";

export default function Home() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState<HomepageSection[]>(DEFAULT_HOMEPAGE_SECTIONS);
  const [campaign, setCampaign] = useState<Partial<Campaign>>({});
  const [heroCta, setHeroCta] = useState("Shop Collection");

  useEffect(() => {
    let active = true;
    void loadCatalogProducts({ limit: 24 }).then((rows) => {
      if (active) {
        setProducts(rows);
        setLoading(false);
      }
    });
    void supabase.rpc("public_homepage_sections").then(({ data }) => {
      if (active && data) setSections(normalizeHomepageSections(data));
    });
    void supabase.rpc("public_campaign").then(({ data }) => {
      if (active && data) setCampaign(data as Partial<Campaign>);
    });
    void supabase.rpc("assign_ab_variant", {
      p_slug: "homepage-hero-cta",
      p_session_id: sessionId(),
    }).then(({ data }) => {
      if (active && data === "B") setHeroCta("Shop Ghana Drops");
    });
    return () => {
      active = false;
    };
  }, []);

  const arrivalProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    price: product.price,
    image_url: product.image_url,
    created_at: product.created_at,
    is_published: true,
    sales_count: product.popularity ?? 0,
    category: product.category,
    stock_quantity: product.stock_quantity,
    stock_by_size: product.stock_by_size,
  }));

  const featured = useMemo(() => {
    return (
      products.find((product) => product.is_featured) ||
      products.find((product) => /adwoa/i.test(product.name)) ||
      products[0] ||
      null
    );
  }, [products]);

  const trending = products.filter((product) => product.is_trending).slice(0, 4);
  const trendingFallback = trending.length ? trending : products.slice(4, 8);
  const editors = products.filter((product) => product.is_editors_pick).slice(0, 4);
  const editorsFallback = editors.length ? editors : products.slice(2, 6);

  return (
    <>
      <AnnouncementBar />
      <StorefrontHeader />

      <main className="min-h-screen text-[#0c2430]">
        {sectionVisible(sections, "hero") && (
        <HeroVideoBanner
          eyebrow={campaign.eyebrow || DEFAULT_CAMPAIGN.eyebrow}
          posterSrc={campaign.image || DEFAULT_CAMPAIGN.image}
          videoSrc={campaign.video || undefined}
          title={campaign.title || DEFAULT_CAMPAIGN.title}
          subtitle={campaign.subtitle || DEFAULT_CAMPAIGN.subtitle}
          ctaLabel={campaign.ctaLabel || heroCta}
          ctaHref={campaign.ctaHref || (heroCta === "Shop Ghana Drops" ? "/drops" : "/collection")}
        />
        )}

        {sectionVisible(sections, "trust") && (
        <div className="border-b border-[#0d6e8a]/10 bg-[#e5f6f2] px-16 py-2.5 text-[#0f6b5c] sm:px-4">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] font-semibold sm:justify-between sm:text-xs">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <span>✓ Made in Ghana</span>
              <span className="hidden text-black/20 sm:inline">|</span>
              <span>✓ Nationwide delivery</span>
              <span className="hidden text-black/20 sm:inline">|</span>
              <span>✓ Paystack protected</span>
            </div>
            <a href="/delivery-returns" className="underline-offset-2 hover:underline">
              Delivery & returns
            </a>
          </div>
        </div>
        )}

        {sectionVisible(sections, "featured") && featured && (
          <FeaturedProductSpotlight
            title={featured.name}
            subtitle="Featured spotlight"
            description={
              featured.description?.trim() ||
              "The Adwoa Atelier piece leading this coastal drop — cut for ease, finished for the long wear."
            }
            imageSrc={featured.image_url || "/hero/campaign.PNG"}
            priceLabel={<DisplayPrice amount={Number(featured.price)} />}
            href={`/products/${featured.id}`}
            ctaLabel="View this piece"
          />
        )}

        {sectionVisible(sections, "categories") && <CategoryShowcaseSection />}
        {sectionVisible(sections, "occasions") && <OccasionShowcaseSection />}

        {loading ? (
          <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-6 h-8 w-48 animate-pulse rounded bg-[#c5e4ee]" />
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="animate-pulse overflow-hidden rounded-xl border border-[#d7eef4] bg-white">
                  <div className="aspect-[4/5] w-full bg-[#d7eef4]" />
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            {sectionVisible(sections, "arrivals") && <NewArrivalsSection products={arrivalProducts} limit={8} title="New Arrivals" viewAllHref="/collection" />}
            {sectionVisible(sections, "bestsellers") && <BestSellersSection products={arrivalProducts} limit={4} title="Best Sellers" viewAllHref="/collection?sort=popularity" />}
            {sectionVisible(sections, "trending") && <NewArrivalsSection
              products={trendingFallback.map((product) => ({
                id: product.id,
                name: product.name,
                price: product.price,
                image_url: product.image_url,
                created_at: product.created_at,
                is_published: true,
                category: product.category,
                stock_quantity: product.stock_quantity,
                stock_by_size: product.stock_by_size,
              }))}
              limit={4}
              title="Trending now"
              viewAllHref="/collection?sort=popularity"
            />}
            {sectionVisible(sections, "editors") && <NewArrivalsSection
              products={editorsFallback.map((product) => ({
                id: product.id,
                name: product.name,
                price: product.price,
                image_url: product.image_url,
                created_at: product.created_at,
                is_published: true,
                category: product.category,
                stock_quantity: product.stock_quantity,
                stock_by_size: product.stock_by_size,
              }))}
              limit={4}
              title="Editor's picks"
              viewAllHref="/collection"
            />}
          </>
        )}

        {sectionVisible(sections, "recently") && <HomeRecentlyViewed />}
        {sectionVisible(sections, "recommended") && <RecommendedProducts />}

        {sectionVisible(sections, "story") && (
        <section id="story" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#4d6a78]">Our Approach</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#062033] sm:text-4xl">
                Small-batch. Intentional. Rooted in Accra.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#4d6a78] sm:text-base">
                Every piece is designed and produced with care — from heavyweight
                essentials to limited artist capsules and made-to-measure
                commissions. We prioritise fit, fabric, and finish over volume.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="/custom-order" className="rounded-full bg-[#062033] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-white">
                  Start a custom brief
                </a>
                <a href="/quality-promise" className="rounded-full border border-[#0d6e8a]/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#062033]">
                  Quality promise
                </a>
              </div>
            </div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-[#d7eef4] lg:aspect-[5/6]">
              <img src="/hero/campaign.PNG" alt="MARS & CO. studio work" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#062033]/50 via-transparent to-transparent" />
              <p className="absolute bottom-5 left-5 right-5 text-sm font-medium text-white">
                Studio notes from Accra — limited runs, tracked dispatch.
              </p>
            </div>
          </div>
        </section>
        )}

        {sectionVisible(sections, "faq") && <StorefrontFaqSection />}
        {sectionVisible(sections, "newsletter") && <NewsletterSignupSection />}
      </main>

      <StorefrontFooter />
    </>
  );
}
