export type ImageSearchProfile = {
  hex: string;
  colourName: string;
  tags: string[];
};

const COLOUR_BUCKETS: Array<{ name: string; test: (h: number, s: number, l: number) => boolean }> = [
  { name: "black", test: (_h, _s, l) => l < 0.16 },
  { name: "white", test: (_h, s, l) => l > 0.86 && s < 0.18 },
  { name: "grey", test: (_h, s, l) => s < 0.16 && l >= 0.16 && l <= 0.86 },
  { name: "navy", test: (h, s, l) => h >= 200 && h <= 250 && l < 0.38 && s > 0.2 },
  { name: "blue", test: (h, s) => h >= 190 && h <= 250 && s >= 0.18 },
  { name: "green", test: (h, s) => h >= 80 && h < 170 && s >= 0.16 },
  { name: "yellow", test: (h, s) => h >= 45 && h < 70 && s >= 0.2 },
  { name: "orange", test: (h, s) => h >= 20 && h < 45 && s >= 0.25 },
  { name: "red", test: (h, s) => (h < 20 || h >= 340) && s >= 0.25 },
  { name: "pink", test: (h, s, l) => h >= 300 && h < 340 && s >= 0.18 && l > 0.4 },
  { name: "brown", test: (h, s, l) => h >= 15 && h < 45 && s >= 0.18 && l < 0.45 },
  { name: "cream", test: (h, s, l) => h >= 30 && h < 60 && s < 0.35 && l > 0.7 },
];

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

function colourNameFromRgb(r: number, g: number, b: number) {
  const { h, s, l } = rgbToHsl(r, g, b);
  return COLOUR_BUCKETS.find((bucket) => bucket.test(h, s, l))?.name ?? "neutral";
}

function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

export async function extractImageSearchProfile(
  file: File
): Promise<ImageSearchProfile> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const size = 48;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Could not read that image.");
  }
  context.drawImage(bitmap, 0, 0, size, size);
  bitmap.close();
  const { data } = context.getImageData(0, 0, size, size);

  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  const votes = new Map<string, number>();

  for (let i = 0; i < data.length; i += 16) {
    const pr = data[i];
    const pg = data[i + 1];
    const pb = data[i + 2];
    const alpha = data[i + 3];
    if (alpha < 80) continue;
    r += pr;
    g += pg;
    b += pb;
    count += 1;
    const name = colourNameFromRgb(pr, pg, pb);
    votes.set(name, (votes.get(name) ?? 0) + 1);
  }

  if (!count) {
    throw new Error("That image did not contain readable colour.");
  }

  r = Math.round(r / count);
  g = Math.round(g / count);
  b = Math.round(b / count);
  const ranked = [...votes.entries()].sort((a, b) => b[1] - a[1]);
  const colourName = ranked[0]?.[0] ?? colourNameFromRgb(r, g, b);
  const tags = ranked.slice(0, 3).map(([name]) => name);

  return { hex: toHex(r, g, b), colourName, tags };
}

export function productMatchesImageSearch(
  product: {
    name: string;
    category?: string | null;
    description?: string | null;
    colour?: string | null;
    keywords?: string | null;
  },
  profile: ImageSearchProfile
) {
  const haystack = [
    product.name,
    product.category,
    product.description,
    product.colour,
    product.keywords,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return profile.tags.some((tag) => haystack.includes(tag)) ||
    haystack.includes(profile.colourName);
}
