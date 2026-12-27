export type DeliveryZoneId =
  | "accra"
  | "tema"
  | "kumasi"
  | "takoradi"
  | "central"
  | "pickup"
  | "other";

export type DeliveryZone = {
  id: DeliveryZoneId;
  label: string;
  fee: number;
  window: string;
  minDays: number;
  maxDays: number;
  regions: string[];
};

export const DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: "accra",
    label: "Accra",
    fee: 25,
    window: "2–3 business days",
    minDays: 1,
    maxDays: 2,
    regions: ["Greater Accra"],
  },
  {
    id: "tema",
    label: "Tema",
    fee: 30,
    window: "1–3 business days",
    minDays: 1,
    maxDays: 3,
    regions: ["Greater Accra"],
  },
  {
    id: "kumasi",
    label: "Kumasi",
    fee: 45,
    window: "2–4 business days",
    minDays: 2,
    maxDays: 4,
    regions: ["Ashanti"],
  },
  {
    id: "takoradi",
    label: "Takoradi",
    fee: 50,
    window: "3–5 business days",
    minDays: 3,
    maxDays: 5,
    regions: ["Western"],
  },
  {
    id: "central",
    label: "Central Region (Free Delivery — GHS 0)",
    fee: 0,
    window: "2–4 business days",
    minDays: 2,
    maxDays: 4,
    regions: ["Central"],
  },
  {
    id: "pickup",
    label: "Studio Self-Pickup (GHS 0)",
    fee: 0,
    window: "Collect Monday–Saturday, 10:00–18:00 GMT",
    minDays: 1,
    maxDays: 2,
    regions: ["Greater Accra"],
  },
  {
    id: "other",
    label: "Other Ghana regions",
    fee: 60,
    window: "3–7 business days",
    minDays: 3,
    maxDays: 7,
    regions: [],
  },
];

export function getDeliveryZone(id: string | null | undefined): DeliveryZone {
  return (
    DELIVERY_ZONES.find((zone) => zone.id === id) ??
    DELIVERY_ZONES.find((zone) => zone.id === "other") ??
    DELIVERY_ZONES[0]
  );
}

export function formatDeliveryFeeLabel(fee: number) {
  return fee === 0 ? "Free Delivery — GHS 0" : `GHS ${fee.toFixed(2)}`;
}

export function inferDeliveryZone(city: string, region: string): DeliveryZoneId {
  const haystack = `${city} ${region}`.toLowerCase();
  if (haystack.includes("tema")) return "tema";
  if (haystack.includes("accra") || haystack.includes("greater accra")) {
    return "accra";
  }
  if (haystack.includes("kumasi") || haystack.includes("ashanti")) {
    return "kumasi";
  }
  if (haystack.includes("takoradi") || haystack.includes("sekondi")) {
    return "takoradi";
  }
  if (
    haystack.includes("central") ||
    haystack.includes("cape coast") ||
    haystack.includes("kasoa") ||
    haystack.includes("winneba") ||
    haystack.includes("mankessim") ||
    haystack.includes("saltpond") ||
    haystack.includes("elmina")
  ) {
    return "central";
  }
  return "other";
}

function addBusinessDays(start: Date, days: number) {
  const date = new Date(start);
  let remaining = days;
  while (remaining > 0) {
    date.setDate(date.getDate() + 1);
    const weekday = date.getDay();
    if (weekday !== 0 && weekday !== 6) remaining -= 1;
  }
  return date;
}

export function estimateDeliveryWindow(zoneId: string, from: Date) {
  const zone = getDeliveryZone(zoneId);
  const start = addBusinessDays(from, zone.minDays);
  const end = addBusinessDays(from, zone.maxDays);
  const format = (value: Date) =>
    value.toLocaleDateString("en-GH", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  return {
    zone,
    start,
    end,
    label: `${format(start)} – ${format(end)}`,
  };
}

export const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Central",
  "Eastern",
  "Western",
  "Western North",
  "Volta",
  "Oti",
  "Northern",
  "North East",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
  "Savannah",
] as const;
