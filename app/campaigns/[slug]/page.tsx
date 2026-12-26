"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { Countdown } from "@/app/components/countdown";
import { supabase } from "@/lib/supabase";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { FALLBACK_CAMPAIGNS, FALLBACK_DROPS } from "@/lib/drops";
import { formatPriceGhs } from "@/lib/format-price";

function CampaignContent() {
  const { slug } = useParams<{ slug: string }>();
  const fallback = FALLBACK_CAMPAIGNS.find((item) => item.slug === slug);
  const drop = FALLBACK_DROPS.find((item) => item.slug === slug);
  const [title, setTitle] = useState(fallback?.title ?? "Campaign");
  const [subtitle, setSubtitle] = useState(fallback?.subtitle ?? "");
  const [copy, setCopy] = useState(fallback?.hero_copy ?? "This campaign page is ready to share.");
  const [products, setProducts] = useState<CatalogProduct[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data }, catalog] = await Promise.all([
        supabase.from("campaigns").select("*").eq("slug", slug).maybeSingle(),
        loadCatalogProducts({ limit: 8 }),
      ]);
      if (!active) return;
      if (data) {
        setTitle(data.title);
        setSubtitle(data.subtitle);
        setCopy(data.hero_copy);
      }
      setProducts(catalog);
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  async function share() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this campaign link", url);
    }
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen text-[#06243d]">
        <section className="bg-[#072a4a] px-4 py-14 text-white">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs uppercase tracking-[0.22em] text-[#7ec4f0]">Campaign</p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{title}</h1>
            <p className="mt-3 text-[#b9daf0]">{subtitle}</p>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/80">{copy}</p>
            {drop && <div className="mt-6"><Countdown target={drop.launch_at} /></div>}
            <button type="button" onClick={() => void share()} className="mt-6 rounded-full bg-[#7ec4f0] px-5 py-2.5 text-sm text-[#072a4a]">
              Copy shareable link
            </button>
          </div>
        </section>
        <section className="mx-auto grid max-w-5xl gap-4 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <Link key={product.id} href={`/products/${product.id}`} className="rounded-2xl bg-[#e8f4fc] p-3">
              <img src={product.image_url || "/logo.jpeg"} alt={product.name} className="h-40 w-full rounded-xl object-cover" />
              <p className="mt-2 text-sm">{product.name}</p>
              <p className="text-sm font-medium">{formatPriceGhs(Number(product.price))}</p>
            </Link>
          ))}
          {products.length === 0 && (
            <p className="col-span-full text-sm text-[#2f5270]">Curated pieces will appear here when the catalogue is available.</p>
          )}
        </section>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function CampaignPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading campaign...</main>}>
      <CampaignContent />
    </Suspense>
  );
}
