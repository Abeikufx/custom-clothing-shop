import { STUDIO_FONTS, type Placement, type StudioDesign } from "@/lib/studio";

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load artwork."));
    image.src = src;
  });
}

export async function exportStudioMockup(design: StudioDesign, placement: Placement) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1120;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");

  ctx.fillStyle = "#d6ebf8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = design.garmentColour;
  if (design.garment === "cap") {
    ctx.beginPath();
    ctx.ellipse(450, 620, 280, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(450, 500, 230, 160, 0, Math.PI, 0);
    ctx.fill();
  } else if (design.garment === "tote") {
    ctx.fillRect(220, 280, 460, 560);
    ctx.lineWidth = 28;
    ctx.strokeStyle = design.garmentColour;
    ctx.beginPath();
    ctx.arc(450, 280, 120, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(250, 220);
    ctx.lineTo(650, 220);
    ctx.lineTo(760, 340);
    ctx.lineTo(680, 400);
    ctx.lineTo(680, 920);
    ctx.lineTo(220, 920);
    ctx.lineTo(220, 400);
    ctx.lineTo(140, 340);
    ctx.closePath();
    ctx.fill();
  }

  const side = design.sides[placement];
  if (side?.artworkDataUrl) {
    try {
      const image = await loadImage(side.artworkDataUrl);
      const size = 220 * side.artworkScale;
      ctx.save();
      ctx.translate(450 + side.artworkX * 3, 520 + side.artworkY * 3);
      ctx.rotate((side.artworkRotation * Math.PI) / 180);
      ctx.drawImage(image, -size / 2, -size / 2, size, size);
      ctx.restore();
    } catch {
      // Keep the garment even if artwork cannot be drawn.
    }
  }

  if (side?.text) {
    const font = STUDIO_FONTS.find((item) => item.id === side.font)?.family ?? "sans-serif";
    ctx.save();
    ctx.translate(450 + side.textX * 3, 620 + side.textY * 3);
    ctx.rotate((side.textRotation * Math.PI) / 180);
    ctx.fillStyle = side.printColour;
    ctx.font = `600 ${Math.round(42 * side.textScale)}px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText(side.text, 0, 0);
    ctx.restore();
  }

  ctx.fillStyle = "#072a4a";
  ctx.font = "600 22px Outfit, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`MARS & CO. · ${placement}`, 450, 1040);

  const link = document.createElement("a");
  link.download = `mars-mockup-${placement.toLowerCase().replace(/\s+/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
