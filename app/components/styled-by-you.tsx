"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Photo = { id: string; photo_url: string; caption: string; social_handle?: string | null };

export function StyledByYou({ productId }: { productId: string }) {
  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    void supabase
      .from("community_photos")
      .select("id, photo_url, caption, social_handle")
      .eq("status", "approved")
      .eq("product_id", productId)
      .limit(8)
      .then(({ data }) => setPhotos((data ?? []) as Photo[]));
  }, [productId]);

  if (!photos.length) return null;

  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl">Styled by You</h2>
      <div className="mt-4 flex gap-3 overflow-x-auto no-scrollbar">
        {photos.map((photo) => (
          <figure key={photo.id} className="w-36 shrink-0">
            <img src={photo.photo_url} alt={photo.caption} className="h-44 w-36 rounded-2xl object-cover" />
            <figcaption className="mt-2 text-xs text-[#2f5270]">{photo.social_handle || photo.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
