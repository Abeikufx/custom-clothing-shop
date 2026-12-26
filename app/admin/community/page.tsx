"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

type Photo = {
  id: string;
  photo_url: string;
  caption: string;
  status: string;
};

export default function AdminCommunityPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("community_photos")
      .select("id, photo_url, caption, status")
      .order("created_at", { ascending: false });
    if (error) {
      setMessage(isMissingRelationError(error) ? "Community moderation appears after the Stage 2 migration." : error.message);
      return;
    }
    setPhotos((data ?? []) as Photo[]);
  }

  useEffect(() => {
    let active = true;
    async function loadPhotos() {
      const { data, error } = await supabase
        .from("community_photos")
        .select("id, photo_url, caption, status")
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) {
        setMessage(isMissingRelationError(error) ? "Community moderation appears after the Stage 2 migration." : error.message);
        return;
      }
      setPhotos((data ?? []) as Photo[]);
    }
    void loadPhotos();
    return () => {
      active = false;
    };
  }, []);

  async function setStatus(id: string, status: "approved" | "rejected") {
    const { error } = await supabase.from("community_photos").update({ status }).eq("id", id);
    setMessage(error ? "Could not update that photo." : `Photo ${status}.`);
    await load();
  }

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-4xl">Community approvals</h1>
        {message && <p className="mt-3 text-sm">{message}</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {photos.map((photo) => (
            <article key={photo.id} className="rounded-2xl bg-[#e8f4fc] p-4">
              <img src={photo.photo_url} alt={photo.caption} className="h-48 w-full rounded-xl object-cover" />
              <p className="mt-2 text-sm">{photo.caption}</p>
              <p className="text-xs capitalize">{photo.status}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => void setStatus(photo.id, "approved")} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">Approve</button>
                <button type="button" onClick={() => void setStatus(photo.id, "rejected")} className="rounded-full border px-4 py-2 text-sm">Reject</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
