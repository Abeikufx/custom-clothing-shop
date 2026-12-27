import {
  STUDIO_FONTS,
  clampRotation,
  clampScale,
  type Placement,
  type StudioDesign,
} from "@/lib/studio";

const TEXTURE_SIZE = 1024;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load artwork."));
    image.src = src;
  });
}

function hexToRgb(hex: string) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((part) => part + part).join("") : value;
  const numeric = Number.parseInt(full, 16);
  if (!Number.isFinite(numeric)) return { r: 7, g: 42, b: 74 };
  return { r: (numeric >> 16) & 255, g: (numeric >> 8) & 255, b: numeric & 255 };
}

export function fabricFinish(fabric: StudioDesign["fabric"]) {
  if (fabric === "heavy") return { roughness: 0.72, sheen: 0.08 };
  if (fabric === "fleece") return { roughness: 0.92, sheen: 0.02 };
  if (fabric === "mesh") return { roughness: 0.64, sheen: 0.12 };
  return { roughness: 0.84, sheen: 0.04 };
}

export function createClothMaps() {
  const size = 512;
  const height = document.createElement("canvas");
  height.width = size;
  height.height = size;
  const heightCtx = height.getContext("2d");
  const normal = document.createElement("canvas");
  normal.width = size;
  normal.height = size;
  const normalCtx = normal.getContext("2d");
  const roughness = document.createElement("canvas");
  roughness.width = size;
  roughness.height = size;
  const roughCtx = roughness.getContext("2d");
  if (!heightCtx || !normalCtx || !roughCtx) {
    return { normal, roughness };
  }

  const image = heightCtx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = x / size;
      const ny = y / size;
      const fold =
        Math.sin(nx * 18 + Math.sin(ny * 9) * 1.8) * 0.35 +
        Math.sin(ny * 22 + nx * 6) * 0.22 +
        Math.sin((nx + ny) * 40) * 0.08 +
        Math.sin(nx * 70) * Math.cos(ny * 55) * 0.05;
      const value = Math.max(0, Math.min(255, Math.round(128 + fold * 70)));
      const index = (y * size + x) * 4;
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 255;
    }
  }
  heightCtx.putImageData(image, 0, 0);

  const source = heightCtx.getImageData(0, 0, size, size).data;
  const normalData = normalCtx.createImageData(size, size);
  const roughData = roughCtx.createImageData(size, size);
  const sample = (x: number, y: number) => source[((y + size) % size) * size * 4 + ((x + size) % size) * 4] / 255;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = sample(x + 1, y) - sample(x - 1, y);
      const dy = sample(x, y + 1) - sample(x, y - 1);
      const nx = -dx * 2.4;
      const ny = -dy * 2.4;
      const nz = 1;
      const length = Math.hypot(nx, ny, nz) || 1;
      const index = (y * size + x) * 4;
      normalData.data[index] = Math.round(((nx / length) * 0.5 + 0.5) * 255);
      normalData.data[index + 1] = Math.round(((ny / length) * 0.5 + 0.5) * 255);
      normalData.data[index + 2] = Math.round(((nz / length) * 0.5 + 0.5) * 255);
      normalData.data[index + 3] = 255;
      const rough = 170 + Math.round(sample(x, y) * 50);
      roughData.data[index] = rough;
      roughData.data[index + 1] = rough;
      roughData.data[index + 2] = rough;
      roughData.data[index + 3] = 255;
    }
  }
  normalCtx.putImageData(normalData, 0, 0);
  roughCtx.putImageData(roughData, 0, 0);
  return { normal, roughness };
}

async function paintSide(
  ctx: CanvasRenderingContext2D,
  design: StudioDesign,
  placement: Placement,
  box: { x: number; y: number; w: number; h: number }
) {
  const side = design.sides[placement];
  if (!side) return;
  const font = STUDIO_FONTS.find((item) => item.id === side.font)?.family ?? "sans-serif";
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;

  if (side.artworkDataUrl) {
    try {
      const image = await loadImage(side.artworkDataUrl);
      const size = Math.min(box.w, box.h) * 0.42 * clampScale(side.artworkScale);
      ctx.save();
      ctx.translate(cx + side.artworkX * 2.2, cy + side.artworkY * 2.2);
      ctx.rotate((clampRotation(side.artworkRotation) * Math.PI) / 180);
      ctx.drawImage(image, -size / 2, -size / 2, size, size);
      ctx.restore();
    } catch {
      // Keep the garment colour if artwork cannot be drawn.
    }
  }

  if (side.text.trim()) {
    ctx.save();
    ctx.translate(cx + side.textX * 2.2, cy + side.textY * 2.2);
    ctx.rotate((clampRotation(side.textRotation) * Math.PI) / 180);
    ctx.fillStyle = side.printColour;
    ctx.font = `600 ${Math.round(54 * clampScale(side.textScale))}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(side.text, 0, 0, box.w * 0.82);
    ctx.restore();
  }
}

export async function paintGarmentCanvas(
  design: StudioDesign,
  view: "front" | "back" | "left-sleeve" | "right-sleeve"
) {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const { r, g, b } = hexToRgb(design.garmentColour);
  ctx.fillStyle = design.garmentColour;
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  const shade = ctx.createLinearGradient(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  shade.addColorStop(0, `rgba(255,255,255,0.08)`);
  shade.addColorStop(1, `rgba(0,0,0,0.12)`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  ctx.strokeStyle = `rgba(${Math.max(0, r - 18)}, ${Math.max(0, g - 18)}, ${Math.max(0, b - 18)}, 0.35)`;
  ctx.lineWidth = 10;
  ctx.strokeRect(28, 28, TEXTURE_SIZE - 56, TEXTURE_SIZE - 56);

  if (view === "front") {
    await paintSide(ctx, design, "Front", { x: 180, y: 220, w: 664, h: 620 });
    await paintSide(ctx, design, "Left Chest", { x: 210, y: 180, w: 220, h: 180 });
  } else if (view === "back") {
    await paintSide(ctx, design, "Back", { x: 180, y: 200, w: 664, h: 640 });
  } else if (view === "left-sleeve") {
    await paintSide(ctx, design, "Left Sleeve", { x: 220, y: 280, w: 580, h: 420 });
  } else {
    await paintSide(ctx, design, "Right Sleeve", { x: 220, y: 280, w: 580, h: 420 });
  }

  return canvas;
}

export async function paintPrintCanvas(
  design: StudioDesign,
  view: "front" | "back" | "left-sleeve" | "right-sleeve"
) {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  if (view === "front") {
    await paintSide(ctx, design, "Front", { x: 180, y: 220, w: 664, h: 620 });
    await paintSide(ctx, design, "Left Chest", { x: 210, y: 180, w: 220, h: 180 });
  } else if (view === "back") {
    await paintSide(ctx, design, "Back", { x: 180, y: 200, w: 664, h: 640 });
  } else if (view === "left-sleeve") {
    await paintSide(ctx, design, "Left Sleeve", { x: 220, y: 280, w: 580, h: 420 });
  } else {
    await paintSide(ctx, design, "Right Sleeve", { x: 220, y: 280, w: 580, h: 420 });
  }

  return canvas;
}
