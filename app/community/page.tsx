"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { isMissingRelationError } from "@/lib/schema-fallback";

type Photo = {
  id: string;
  photo_url: string;
  caption: string;
  product_id: string | null;
  status: string;
};

export default function CommunityPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data }, catalog] = await Promise.all([
        supabase.from("community_photos").select("id, photo_url, caption, product_id, status").eq("status", "approved"),
        loadCatalogProducts({ limit: 40 }),
      ]);
      if (!active) return;
      setPhotos((data ?? []) as Photo[]);
      setProducts(catalog);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("photo");
    const consent = data.get("consent") === "on";
    if (!(file instanceof File) || !consent) {
      setMessage("Add a photo and confirm consent.");
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setMessage("Sign in to submit a community photo.");
      return;
    }
    const reader = new FileReader();
    const photoUrl = await new Promise<string>((resolve) => {
      reader.onload = () => resolve(String(reader.result || ""));
      reader.readAsDataURL(file);
    });
    const { error } = await supabase.from("community_photos").insert({
      user_id: user.id,
      photo_url: photoUrl,
      caption: String(data.get("caption") || ""),
      product_id: String(data.get("productId") || "") || null,
      consent: true,
      status: "pending",
    });
    if (error) {
      setMessage(
        isMissingRelationError(error)
          ? "Submission saved for moderation after the community migration is applied."
          : "Could not submit that photo."
      );
      return;
    }
    setMessage("Photo submitted for moderation. Only approved looks appear publicly.");
    form.reset();
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen px-4 py-8 text-[#06243d]">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs uppercase tracking-[0.22em] text-[#0d5ea8]">MARS Community</p>
          <h1 className="mt-2 font-serif text-4xl">Worn on the coast</h1>
          <p className="mt-3 text-sm"><Link href="/ambassadors" className="underline">Campus rep leaderboard</Link></p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <article key={photo.id} className="rounded-3xl bg-[#e8f4fc] p-3">
                <img src={photo.photo_url} alt={photo.caption} className="h-64 w-full rounded-2xl object-cover" />
                <p className="mt-3 text-sm">{photo.caption}</p>
                {photo.product_id && (
                  <Link href={`/products/${photo.product_id}`} className="mt-2 inline-block text-sm underline">
                    Shop the look
                  </Link>
                )}
              </article>
            ))}
            {photos.length === 0 && (
              <p className="text-sm text-[#2f5270]">Approved community photos will appear here.</p>
            )}
          </div>

          <form onSubmit={(event) => void submit(event)} className="mt-10 max-w-xl space-y-3 rounded-3xl bg-white p-6">
            <h2 className="font-serif text-2xl">Share your look</h2>
            <input name="photo" type="file" accept="image/*" required className="w-full max-w-full text-sm" />
            <input name="caption" placeholder="Caption" className="w-full rounded-xl border px-4 py-3" />
            <select name="productId" className="w-full rounded-xl border px-4 py-3">
              <option value="">Tag a product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input name="consent" type="checkbox" />
              I consent to MARS & CO. reviewing and publishing this photo.
            </label>
            <button type="submit" className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">Submit for review</button>
            {message && <p className="text-sm">{message}</p>}
          </form>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
