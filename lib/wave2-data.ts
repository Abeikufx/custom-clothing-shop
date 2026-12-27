import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

export type Artist = {
  id: string;
  slug: string;
  name: string;
  bio: string;
  image_url?: string | null;
  instagram?: string | null;
  twitter?: string | null;
  tiktok?: string | null;
  featured?: boolean | null;
};

export type MerchBundle = {
  id: string;
  slug: string;
  title: string;
  description: string;
  artist_id?: string | null;
  product_ids?: string[] | null;
  price: number;
  edition_size?: number | null;
  remaining?: number | null;
};

export type PreorderCampaign = {
  id: string;
  slug: string;
  title: string;
  description: string;
  artist_id?: string | null;
  goal: number;
  current_count: number;
  ends_at?: string | null;
};

export type LookbookStory = {
  id: string;
  slug: string;
  title: string;
  season: string;
  artist_id?: string | null;
  cover_url?: string | null;
};

export type LookbookSlide = {
  id: string;
  story_id: string;
  image_url: string;
  caption: string;
  sort_order: number;
};

export type LookbookHotspot = {
  id: string;
  slide_id: string;
  product_id: string;
  x_percent: number;
  y_percent: number;
};

export const FALLBACK_ARTISTS: Artist[] = [
  {
    id: "blacko",
    slug: "blacko",
    name: "Blacko",
    bio: "Accra artist capsule with heavyweight tees and numbered tour pieces.",
    instagram: "@blacko",
    image_url: "https://rniworxgbfanzfksdmfl.supabase.co/storage/v1/object/public/IMAGES/blacko-vintage-collage-tee.jpg",
  },
  {
    id: "sza",
    slug: "sza",
    name: "SZA",
    bio: "Limited merch stories cut for late sets and coastal weekends.",
    instagram: "@sza",
    image_url: "https://rniworxgbfanzfksdmfl.supabase.co/storage/v1/object/public/IMAGES/sza-retro-collage-tee.jpg",
  },
  {
    id: "ara-the-jay",
    slug: "ara-the-jay",
    name: "ARA / The Jay",
    bio: "Creator collaboration with studio graphics and small-batch drops.",
    instagram: "@arathejay",
    image_url: "https://rniworxgbfanzfksdmfl.supabase.co/storage/v1/object/public/IMAGES/ara-the-jay-artist-collage-tee.jpg",
  },
  {
    id: "maname-pee",
    slug: "maname-pee",
    name: "Maname / Pee",
    bio: "Tour merch and lookbook stories from the MARS studio floor.",
    instagram: "@manamepee",
    image_url: "https://rniworxgbfanzfksdmfl.supabase.co/storage/v1/object/public/IMAGES/maname-pee-artist-collage-tee.jpg",
  },
];

export const FALLBACK_BUNDLES: MerchBundle[] = [
  {
    id: "blacko-tour-pack",
    slug: "blacko-tour-pack",
    title: "Blacko Tour Pack",
    description: "Numbered tee, tote, and sticker sheet from the Accra tour run.",
    price: 280,
    edition_size: 40,
    remaining: 17,
  },
  {
    id: "jay-studio-bundle",
    slug: "jay-studio-bundle",
    title: "ARA / The Jay Studio Bundle",
    description: "Two creator pieces with remaining edition count.",
    price: 320,
    edition_size: 30,
    remaining: 11,
  },
];

export const FALLBACK_PREORDERS: PreorderCampaign[] = [
  {
    id: "blacko-preorder",
    slug: "blacko-preorder",
    title: "Blacko print-run preorder",
    description: "Production starts when the Accra fan goal is reached.",
    goal: 80,
    current_count: 46,
  },
  {
    id: "pee-capsule-preorder",
    slug: "pee-capsule-preorder",
    title: "Maname / Pee capsule preorder",
    description: "Help unlock the next small-batch print run.",
    goal: 60,
    current_count: 28,
  },
];

export const FALLBACK_LOOKBOOK: LookbookStory[] = [
  {
    id: "harmattan-coast",
    slug: "harmattan-coast",
    title: "Harmattan Coast",
    season: "Harmattan 2026",
    cover_url: "https://rniworxgbfanzfksdmfl.supabase.co/storage/v1/object/public/IMAGES/The%20Sika%20Shirt.png",
  },
  {
    id: "artist-floor",
    slug: "artist-floor",
    title: "Artist Floor Stories",
    season: "Tour 2026",
    cover_url: "https://rniworxgbfanzfksdmfl.supabase.co/storage/v1/object/public/IMAGES/blacko-vintage-collage-tee.jpg",
  },
];

async function loadTable<T>(table: string, fallback: T[]): Promise<T[]> {
  const { data, error } = await supabase.from(table).select("*");
  if (error || !data?.length) {
    if (error && !isMissingRelationError(error)) {
      return fallback;
    }
    return fallback;
  }
  return data as T[];
}

export function loadArtists() {
  return loadTable<Artist>("artists", FALLBACK_ARTISTS);
}

export async function loadArtist(slug: string) {
  const artists = await loadArtists();
  return artists.find((artist) => artist.slug === slug) ?? null;
}

export function loadMerchBundles() {
  return loadTable<MerchBundle>("merch_bundles", FALLBACK_BUNDLES);
}

export function loadPreorders() {
  return loadTable<PreorderCampaign>("preorder_campaigns", FALLBACK_PREORDERS);
}

export function loadLookbookStories() {
  return loadTable<LookbookStory>("lookbook_stories", FALLBACK_LOOKBOOK);
}

export async function loadLookbookSlides(storyId: string) {
  const { data, error } = await supabase
    .from("lookbook_slides")
    .select("*")
    .eq("story_id", storyId)
    .order("sort_order", { ascending: true });
  if (error || !data?.length) {
    return [
      {
        id: `${storyId}-cover`,
        story_id: storyId,
        image_url: "https://rniworxgbfanzfksdmfl.supabase.co/storage/v1/object/public/IMAGES/sza-retro-collage-tee.jpg",
        caption: "Studio look from Accra.",
        sort_order: 0,
      },
    ] as LookbookSlide[];
  }
  return data as LookbookSlide[];
}

export async function loadLookbookHotspots(slideIds: string[]) {
  if (!slideIds.length) return [] as LookbookHotspot[];
  const { data, error } = await supabase
    .from("lookbook_hotspots")
    .select("*")
    .in("slide_id", slideIds);
  if (error) return [] as LookbookHotspot[];
  return (data ?? []) as LookbookHotspot[];
}
