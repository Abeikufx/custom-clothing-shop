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

export type Placement = (typeof PLACEMENTS)[number];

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

export const STUDIO_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
export type StudioSize = (typeof STUDIO_SIZES)[number];

export const FABRICS = [
  { id: "standard", label: "220gsm Standard Cotton", fee: 0 },
  { id: "heavy", label: "280gsm Heavyweight Streetwear", fee: 45 },
  { id: "fleece", label: "360gsm Brushed Fleece", fee: 70 },
  { id: "mesh", label: "Breathable Athletic Mesh", fee: 35 },
] as const;

export const PRINT_METHODS = [
  { id: "dtf", label: "DTF Full-Colour", fee: 0 },
  { id: "screen", label: "Screen Print", fee: 0 },
  { id: "puff", label: "3D Puff Print", fee: 35 },
  { id: "embroidery", label: "Direct Embroidery", fee: 55 },
] as const;

export type SideDesign = {
  artworkDataUrl: string;
  text: string;
  font: (typeof STUDIO_FONTS)[number]["id"];
  printColour: string;
  artworkScale: number;
  artworkX: number;
  artworkY: number;
  artworkRotation: number;
  textScale: number;
  textX: number;
  textY: number;
  textRotation: number;
};

export type StudioDesign = {
  garment: (typeof GARMENTS)[number]["id"];
  garmentColour: string;
  printColour: string;
  placement: Placement;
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
  sides: Record<Placement, SideDesign>;
  sizeMatrix: Record<StudioSize, number>;
  fabric: (typeof FABRICS)[number]["id"];
  printMethod: (typeof PRINT_METHODS)[number]["id"];
};

export const EMPTY_SIDE: SideDesign = {
  artworkDataUrl: "",
  text: "",
  font: "outfit",
  printColour: "#e8f4fc",
  artworkScale: 1,
  artworkX: 0,
  artworkY: 0,
  artworkRotation: 0,
  textScale: 1,
  textX: 0,
  textY: 28,
  textRotation: 0,
};

export function emptySides(): Record<Placement, SideDesign> {
  return {
    Front: { ...EMPTY_SIDE },
    Back: { ...EMPTY_SIDE },
    "Left Chest": { ...EMPTY_SIDE },
    "Left Sleeve": { ...EMPTY_SIDE },
    "Right Sleeve": { ...EMPTY_SIDE },
  };
}

export function emptySizeMatrix(): Record<StudioSize, number> {
  return { XS: 0, S: 0, M: 0, L: 0, XL: 0, "2XL": 0, "3XL": 0 };
}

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
  sides: emptySides(),
  sizeMatrix: { ...emptySizeMatrix(), M: 1 },
  fabric: "standard",
  printMethod: "dtf",
};

export const STARTER_TEMPLATES = [
  {
    id: "streetwear",
    label: "Streetwear Drop",
    apply: (): Partial<StudioDesign> => ({
      garment: "hoodie",
      garmentColour: "#111827",
      printMethod: "puff",
      fabric: "heavy",
      sides: {
        ...emptySides(),
        Front: { ...EMPTY_SIDE, text: "MARS", printColour: "#e8f4fc", textScale: 1.2 },
        Back: { ...EMPTY_SIDE, text: "ACCRA NIGHTS", printColour: "#7ec4f0" },
      },
    }),
  },
  {
    id: "tour",
    label: "Artist Tour Merch",
    apply: (): Partial<StudioDesign> => ({
      garment: "tee",
      garmentColour: "#072a4a",
      printMethod: "dtf",
      fabric: "standard",
      sides: {
        ...emptySides(),
        Front: { ...EMPTY_SIDE, text: "TOUR 2026", printColour: "#7ec4f0" },
        Back: { ...EMPTY_SIDE, text: "ACCRA · LAGOS · LONDON", printColour: "#e8f4fc", textScale: 0.85 },
        "Left Sleeve": { ...EMPTY_SIDE, text: "MARS", printColour: "#e8f4fc", textScale: 0.7 },
      },
    }),
  },
  {
    id: "jersey",
    label: "Team Jersey",
    apply: (): Partial<StudioDesign> => ({
      garment: "jersey",
      garmentColour: "#0d5ea8",
      printMethod: "screen",
      fabric: "mesh",
      sides: {
        ...emptySides(),
        Front: { ...EMPTY_SIDE, text: "MARS FC", printColour: "#f8fafc" },
        Back: { ...EMPTY_SIDE, text: "10", printColour: "#f8fafc", textScale: 1.6 },
        "Left Chest": { ...EMPTY_SIDE, text: "GH", printColour: "#f8fafc", textScale: 0.7 },
      },
    }),
  },
  {
    id: "crest",
    label: "Minimal Crest",
    apply: (): Partial<StudioDesign> => ({
      garment: "tee",
      garmentColour: "#e8f4fc",
      printMethod: "embroidery",
      fabric: "standard",
      sides: {
        ...emptySides(),
        "Left Chest": { ...EMPTY_SIDE, text: "M&CO", printColour: "#072a4a", textScale: 0.8 },
      },
    }),
  },
] as const;

const LOCAL_KEY = "mars-studio-designs";
const LOCAL_EVENT = "mars-studio-designs-change";

export function isSideActive(side: SideDesign | undefined) {
  return Boolean(side && (side.artworkDataUrl || side.text.trim()));
}

export function activePlacements(design: StudioDesign): Placement[] {
  return PLACEMENTS.filter((placement) => isSideActive(design.sides[placement]));
}

export function totalUnits(design: StudioDesign) {
  const matrixTotal = STUDIO_SIZES.reduce(
    (sum, size) => sum + Math.max(0, Number(design.sizeMatrix?.[size] || 0)),
    0
  );
  return matrixTotal > 0 ? matrixTotal : Math.max(1, design.quantity || 1);
}

export function volumeDiscountRate(units: number) {
  if (units >= 50) return 0.25;
  if (units >= 25) return 0.18;
  if (units >= 10) return 0.1;
  return 0;
}

export function leadTimeLabel(design: StudioDesign) {
  const units = totalUnits(design);
  if (design.rush) return "Rush 2–3 days";
  if (units >= 10) return "Bulk 7–10 days";
  return "Standard 5–7 days";
}

export function normalizeDesign(input: Partial<StudioDesign> | null | undefined): StudioDesign {
  const base: StudioDesign = {
    ...DEFAULT_DESIGN,
    ...input,
    measurements: { ...DEFAULT_DESIGN.measurements, ...(input?.measurements ?? {}) },
    sides: emptySides(),
    sizeMatrix: { ...emptySizeMatrix(), ...(input?.sizeMatrix ?? {}) },
    fabric: input?.fabric ?? DEFAULT_DESIGN.fabric,
    printMethod:
      input?.printMethod ??
      (input?.finish === "embroidery" ? "embroidery" : DEFAULT_DESIGN.printMethod),
  };

  for (const placement of PLACEMENTS) {
    base.sides[placement] = {
      ...EMPTY_SIDE,
      ...(input?.sides?.[placement] ?? {}),
    };
  }

  if (!input?.sides) {
    const placement = (input?.placement && PLACEMENTS.includes(input.placement)
      ? input.placement
      : "Front") as Placement;
    base.sides[placement] = {
      ...EMPTY_SIDE,
      artworkDataUrl: input?.artworkDataUrl ?? "",
      text: input?.text ?? "",
      font: input?.font ?? "outfit",
      printColour: input?.printColour ?? "#e8f4fc",
      artworkScale: input?.artworkScale ?? 1,
      artworkX: input?.artworkX ?? 0,
      artworkY: input?.artworkY ?? 0,
    };
  }

  return syncLegacyFields(base);
}

export function syncLegacyFields(design: StudioDesign): StudioDesign {
  const active = design.sides[design.placement] ?? EMPTY_SIDE;
  return {
    ...design,
    text: active.text,
    font: active.font,
    printColour: active.printColour,
    artworkDataUrl: active.artworkDataUrl,
    artworkScale: active.artworkScale,
    artworkX: active.artworkX,
    artworkY: active.artworkY,
    finish: design.printMethod === "embroidery" ? "embroidery" : "print",
    quantity: totalUnits(design),
  };
}

export function quoteDesign(designInput: StudioDesign) {
  const design = normalizeDesign(designInput);
  const garment = GARMENTS.find((item) => item.id === design.garment) ?? GARMENTS[0];
  const sides = activePlacements(design);
  const sideCount = Math.max(1, sides.length);
  const placementFee = sides.reduce((sum, placement) => {
    if (placement === "Front") return sum;
    if (placement === "Back") return sum + 25;
    return sum + 18;
  }, sides.includes("Front") || sides.length === 0 ? 0 : 0);
  const fabric = FABRICS.find((item) => item.id === design.fabric) ?? FABRICS[0];
  const method = PRINT_METHODS.find((item) => item.id === design.printMethod) ?? PRINT_METHODS[0];
  const hasArt = sides.length > 0;
  const finishFee = hasArt ? 40 + method.fee : method.fee;
  const extraSides = Math.max(0, sideCount - 1) * 22;
  const rushFee = design.rush ? 50 : 0;
  const units = totalUnits(design);
  const unit =
    garment.base + placementFee + extraSides + finishFee + fabric.fee + rushFee;
  const subtotal = unit * units;
  const discountRate = volumeDiscountRate(units);
  const discount = Math.round(subtotal * discountRate * 100) / 100;
  return {
    garment: garment.base,
    placement: placementFee + extraSides,
    finish: finishFee,
    fabric: fabric.fee,
    method: method.fee,
    rush: rushFee,
    unit,
    quantity: units,
    sides: sideCount,
    discountRate,
    discount,
    subtotal,
    total: Math.max(0, subtotal - discount),
    leadTime: leadTimeLabel(design),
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
    if (!Array.isArray(stored)) return [];
    return stored.map((item: { id?: string; name?: string; payload?: Partial<StudioDesign> }) => ({
      id: String(item.id ?? `local-${Date.now()}`),
      name: String(item.name ?? "Studio draft"),
      payload: normalizeDesign(item.payload),
    }));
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
    { id: `local-${Date.now()}`, name, payload: normalizeDesign(payload) },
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

export function clampScale(value: number) {
  return Math.min(1.8, Math.max(0.5, value));
}

export function clampRotation(value: number) {
  return Math.min(45, Math.max(-45, value));
}
