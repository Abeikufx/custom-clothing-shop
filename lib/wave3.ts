import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

export const BADGE_LABELS: Record<string, string> = {
  first_order: "First Order",
  three_order_streak: "3-Order Streak",
  artist_merch_collector: "Artist Merch Collector",
  central_region_vip: "Central Region VIP",
  custom_studio_creator: "Custom Studio Creator",
};

export const FALLBACK_MYSTERY_BOXES = [
  {
    slug: "harmattan-street-box",
    title: "Harmattan Street Box",
    description: "A surprise Accra streetwear box. Pick size and vibe.",
    price: 220,
    vibe: "streetwear",
  },
  {
    slug: "artist-night-box",
    title: "Artist Night Box",
    description: "Creator merch mystery box packed in the studio.",
    price: 260,
    vibe: "artist_merch",
  },
  {
    slug: "coast-mixed-box",
    title: "Coast Mixed Box",
    description: "Mixed MARS pieces for campus crews and weekend fits.",
    price: 240,
    vibe: "mixed",
  },
];

export type MysteryBox = {
  slug: string;
  title: string;
  description: string;
  price: number;
  vibe: string;
};

export async function loadMysteryBoxes(): Promise<MysteryBox[]> {
  const { data, error } = await supabase
    .from("mystery_boxes")
    .select("slug, title, description, price, vibe")
    .eq("published", true);
  if (error || !data?.length) {
    if (error && !isMissingRelationError(error)) return FALLBACK_MYSTERY_BOXES;
    return FALLBACK_MYSTERY_BOXES;
  }
  return data as MysteryBox[];
}

export function careGuideFor(fabric?: string | null) {
  const value = (fabric || "").toLowerCase();
  if (/silk|satin/.test(value)) {
    return "Hand wash cold, dry in shade, cool iron on reverse. Accra humidity: store fully dry.";
  }
  if (/denim/.test(value)) {
    return "Wash inside out, cold, with similar colours. Hang dry. Avoid hot dryers.";
  }
  if (/fleece|hoodie|brushed/.test(value)) {
    return "Wash cold, reshape while damp, dry flat. Do not iron prints.";
  }
  return "Machine wash cold, gentle cycle, line dry in shade. Warm iron away from prints. Warranty covers manufacturing faults for 30 days after Ghana delivery.";
}

export function sessionId() {
  const key = "mars-session-id";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return "guest-session";
  }
}

export function qrImageUrl(value: string) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(value)}`;
}
