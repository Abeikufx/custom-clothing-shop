export type MarsDrop = {
  id: string;
  slug: string;
  title: string;
  description: string;
  launch_at: string;
  ends_at?: string | null;
  edition_size?: number | null;
  remaining?: number | null;
  flash_sale?: boolean | null;
  flash_discount_percent?: number | null;
};

export const FALLBACK_DROPS: MarsDrop[] = [
  {
    id: "coastal-capsule",
    slug: "coastal-capsule",
    title: "Coastal Capsule",
    description: "Limited Accra drop with numbered pieces and a launch countdown.",
    launch_at: "2026-12-28T09:00:00.000Z",
    ends_at: "2027-01-04T09:00:00.000Z",
    edition_size: 40,
    remaining: 18,
    flash_sale: false,
  },
  {
    id: "harbour-flash",
    slug: "harbour-flash",
    title: "Harbour Flash Sale",
    description: "Forty-eight hours of studio pricing on selected ready-to-wear.",
    launch_at: "2026-12-26T00:00:00.000Z",
    ends_at: "2026-12-29T23:59:00.000Z",
    edition_size: 24,
    remaining: 9,
    flash_sale: true,
    flash_discount_percent: 15,
  },
];

export const FALLBACK_CAMPAIGNS = [
  {
    slug: "coastal-capsule",
    title: "Coastal Capsule",
    subtitle: "A numbered drop from the Accra studio",
    hero_copy: "Small-batch pieces cut for salt air, city heat, and long wear.",
  },
  {
    slug: "harbour-flash",
    title: "Harbour Flash Sale",
    subtitle: "A short window on selected essentials",
    hero_copy: "Flash pricing ends when the harbour clock runs out.",
  },
];

export function formatCountdown(targetIso: string, nowMs: number) {
  const delta = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const total = Math.floor(delta / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return { days, hours, minutes, seconds, done: delta === 0 };
}
