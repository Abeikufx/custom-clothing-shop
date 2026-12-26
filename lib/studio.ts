export const GARMENTS = [
  { id: "tee", label: "Tee", base: 180 },
  { id: "hoodie", label: "Hoodie", base: 320 },
  { id: "jersey", label: "Jersey", base: 240 },
  { id: "cap", label: "Cap", base: 90 },
  { id: "tote", label: "Tote", base: 110 },
] as const;

export const PLACEMENTS = [
  "Front",
  "Back",
  "Left Chest",
  "Right Sleeve",
  "Left Sleeve",
] as const;

export const STUDIO_FONTS = [
  { id: "outfit", label: "Outfit", family: "Outfit, sans-serif" },
  { id: "fraunces", label: "Fraunces", family: "Fraunces, serif" },
  { id: "georgia", label: "Georgia", family: "Georgia, serif" },
  { id: "mono", label: "Studio Mono", family: "ui-monospace, monospace" },
] as const;

export const GARMENT_COLOURS = [
  "#072a4a",
  "#0d5ea8",
  "#e8f4fc",
  "#111827",
  "#7f1d1d",
  "#14532d",
  "#f8fafc",
];

export type StudioDesign = {
  garment: (typeof GARMENTS)[number]["id"];
  garmentColour: string;
  printColour: string;
  placement: (typeof PLACEMENTS)[number];
  text: string;
  font: (typeof STUDIO_FONTS)[number]["id"];
  artworkDataUrl: string;
  artworkScale: number;
  artworkX: number;
  artworkY: number;
  finish: "print" | "embroidery";
  quantity: number;
  rush: boolean;
  unit: "cm" | "in";
  measurements: Record<string, string>;
};

export const DEFAULT_DESIGN: StudioDesign = {
  garment: "tee",
  garmentColour: "#072a4a",
  printColour: "#e8f4fc",
  placement: "Front",
  text: "",
  font: "outfit",
  artworkDataUrl: "",
  artworkScale: 1,
  artworkX: 0,
  artworkY: 0,
  finish: "print",
  quantity: 1,
  rush: false,
  unit: "cm",
  measurements: {
    chest: "",
    waist: "",
    hips: "",
    shoulder: "",
    sleeve: "",
    length: "",
  },
};

const LOCAL_KEY = "mars-studio-designs";
const LOCAL_EVENT = "mars-studio-designs-change";

export function quoteDesign(design: StudioDesign) {
  const garment = GARMENTS.find((item) => item.id === design.garment) ?? GARMENTS[0];
  const placementFee =
    design.placement === "Front" ? 0 : design.placement === "Back" ? 25 : 18;
  const finishFee = design.finish === "embroidery" ? 70 : design.text || design.artworkDataUrl ? 40 : 0;
  const rushFee = design.rush ? 50 : 0;
  const unit = garment.base + placementFee + finishFee + rushFee;
  return {
    garment: garment.base,
    placement: placementFee,
    finish: finishFee,
    rush: rushFee,
    unit,
    quantity: design.quantity,
    total: unit * Math.max(1, design.quantity),
  };
}

export function readLocalDesignsRaw() {
  try {
    return window.localStorage.getItem(LOCAL_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function parseLocalDesigns(raw: string): Array<{ id: string; name: string; payload: StudioDesign }> {
  try {
    const stored = JSON.parse(raw);
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function readLocalDesigns(): Array<{ id: string; name: string; payload: StudioDesign }> {
  return parseLocalDesigns(readLocalDesignsRaw());
}

export function subscribeLocalDesigns(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(LOCAL_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(LOCAL_EVENT, onStoreChange);
  };
}

export function saveLocalDesign(name: string, payload: StudioDesign) {
  const next = [
    { id: `local-${Date.now()}`, name, payload },
    ...readLocalDesigns(),
  ].slice(0, 12);
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(LOCAL_EVENT));
  return next;
}

export const PROOF_STEPS = [
  "Draft",
  "Quote Requested",
  "Proof Ready",
  "Approved",
  "Revision Requested",
  "In Production",
] as const;
