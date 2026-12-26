"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { LookbookStories } from "@/app/components/lookbook-stories";
import { loadArtists, loadMerchBundles, loadPreorders, type Artist, type MerchBundle, type PreorderCampaign } from "@/lib/wave2-data";
import { DisplayPrice } from "@/app/components/display-price";

export default function ArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [bundles, setBundles] = useState<MerchBundle[]>([]);
  const [preorders, setPreorders] = useState<PreorderCampaign[]>([]);

  useEffect(() => {
    void Promise.all([loadArtists(), loadMerchBundles(), loadPreorders()]).then(
      ([nextArtists, nextBundles, nextPreorders]) => {
        setArtists(nextArtists);
        setBundles(nextBundles);
        setPreorders(nextPreorders);
      }
    );
  }, []);

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Artist merch</p>
          <h1 className="mt-2 font-serif text-4xl">Creator storefronts</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#2f5270]">
            Dedicated pages for featured Ghana collaborators, tour bundles, and upcoming drops.
          </p>
          <LookbookStories />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {artists.map((artist) => (
              <Link key={artist.slug} href={`/artists/${artist.slug}`} className="rounded-3xl bg-[#e8f4fc] p-5">
                <img src={artist.image_url || "/hero/campaign.PNG"} alt="" className="h-40 w-full rounded-2xl object-cover" />
                <h2 className="mt-4 font-serif text-2xl">{artist.name}</h2>
                <p className="mt-2 text-sm text-[#2f5270]">{artist.bio}</p>
              </Link>
            ))}
          </div>
          <section className="mt-10">
            <h2 className="font-serif text-3xl">Limited tour bundles</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {bundles.map((bundle) => (
                <article key={bundle.slug} className="rounded-3xl bg-white p-5">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#0d5ea8]">
                    {bundle.remaining ?? "—"} of {bundle.edition_size ?? "—"} left
                  </p>
                  <h3 className="mt-2 font-serif text-2xl">{bundle.title}</h3>
                  <p className="mt-2 text-sm text-[#2f5270]">{bundle.description}</p>
                  <p className="mt-3"><DisplayPrice amount={Number(bundle.price)} /></p>
                </article>
              ))}
            </div>
          </section>
          <section className="mt-10">
            <h2 className="font-serif text-3xl">Pre-order campaigns</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {preorders.map((campaign) => {
                const progress = Math.min(100, Math.round((campaign.current_count / campaign.goal) * 100));
                return (
                  <article key={campaign.slug} className="rounded-3xl bg-[#e8f4fc] p-5">
                    <h3 className="font-serif text-2xl">{campaign.title}</h3>
                    <p className="mt-2 text-sm text-[#2f5270]">{campaign.description}</p>
                    <p className="mt-3 text-sm">{campaign.current_count} / {campaign.goal} pre-orders</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                      <div className="h-full bg-[#0d5ea8]" style={{ width: `${progress}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
