"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { LookbookStories } from "@/app/components/lookbook-stories";
import { ProductCard } from "@/app/components/product-card";
import { loadArtist, loadMerchBundles, loadPreorders, type Artist, type MerchBundle, type PreorderCampaign } from "@/lib/wave2-data";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";
import { PageSkeleton } from "@/app/components/skeleton";

function ArtistDetailContent() {
  const { slug } = useParams<{ slug: string }>();
  const [artist, setArtist] = useState<Artist | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [bundles, setBundles] = useState<MerchBundle[]>([]);
  const [preorders, setPreorders] = useState<PreorderCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const [nextArtist, catalog, nextBundles, nextPreorders] = await Promise.all([
        loadArtist(slug),
        loadCatalogProducts({ category: "Artist Merch" }),
        loadMerchBundles(),
        loadPreorders(),
      ]);
      if (!active) return;
      setArtist(nextArtist);
      const tokens = (nextArtist?.name ?? slug).toLowerCase().split(/[^a-z0-9]+/).filter((part) => part.length > 2);
      setProducts(
        catalog.filter((product) =>
          tokens.some((token) => product.name.toLowerCase().includes(token))
        )
      );
      setBundles(
        nextBundles.filter((bundle) =>
          tokens.some((token) => `${bundle.title} ${bundle.slug}`.toLowerCase().includes(token))
        )
      );
      setPreorders(
        nextPreorders.filter((campaign) =>
          tokens.some((token) => `${campaign.title} ${campaign.slug}`.toLowerCase().includes(token))
        )
      );
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <>
        <StorefrontHeader />
        <PageSkeleton label="Loading artist" />
        <StorefrontFooter />
      </>
    );
  }

  if (!artist) {
    return (
      <>
        <StorefrontHeader />
        <main className="min-h-screen p-8">Artist not found.</main>
        <StorefrontFooter />
      </>
    );
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Link href="/artists" className="text-sm underline">All artists</Link>
          <h1 className="mt-3 font-serif text-4xl">{artist.name}</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#2f5270]">{artist.bio}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {artist.instagram && <span>{artist.instagram}</span>}
            {artist.twitter && <span>{artist.twitter}</span>}
            {artist.tiktok && <span>{artist.tiktok}</span>}
          </div>
          <LookbookStories compact />
          <section className="mt-8">
            <h2 className="font-serif text-2xl">Linked merch</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
          <section className="mt-8">
            <h2 className="font-serif text-2xl">Pre-order campaigns</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {preorders.map((campaign) => {
                const progress = Math.min(100, Math.round((campaign.current_count / campaign.goal) * 100));
                return (
                  <article key={campaign.slug} className="rounded-3xl bg-white p-5">
                    <h3 className="font-serif text-2xl">{campaign.title}</h3>
                    <p className="mt-2 text-sm">{campaign.current_count} / {campaign.goal} pre-orders</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e8f4fc]">
                      <div className="h-full bg-[#0d5ea8]" style={{ width: `${progress}%` }} />
                    </div>
                  </article>
                );
              })}
              {preorders.length === 0 && <p className="text-sm">No open pre-order for this artist yet.</p>}
            </div>
          </section>
          <section className="mt-8">
            <h2 className="font-serif text-2xl">Tour bundles and upcoming drops</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {bundles.map((bundle) => (
                <article key={bundle.slug} className="rounded-3xl bg-[#e8f4fc] p-5">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">
                    Remaining edition {bundle.remaining ?? "—"}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl">{bundle.title}</h3>
                  <p className="mt-2 text-sm">{bundle.description}</p>
                  <p className="mt-3"><DisplayPrice amount={Number(bundle.price)} /></p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function ArtistDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading artist" />}>
      <ArtistDetailContent />
    </Suspense>
  );
}
