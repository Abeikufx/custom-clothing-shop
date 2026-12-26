"use client";

import { STUDIO_FONTS, type StudioDesign } from "@/lib/studio";

export function StudioPreview({ design }: { design: StudioDesign }) {
  const font = STUDIO_FONTS.find((item) => item.id === design.font)?.family ?? "sans-serif";
  const showBack = design.placement === "Back";
  const chest = design.placement === "Left Chest";
  const sleeve = design.placement.includes("Sleeve");

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-[2rem] bg-[#d6ebf8]">
      <svg viewBox="0 0 320 400" className="h-full w-full">
        {design.garment === "cap" ? (
          <g>
            <ellipse cx="160" cy="210" rx="110" ry="28" fill={design.garmentColour} />
            <path d="M70 200c10-70 170-70 180 0" fill={design.garmentColour} />
          </g>
        ) : design.garment === "tote" ? (
          <g>
            <rect x="70" y="110" width="180" height="210" rx="18" fill={design.garmentColour} />
            <path d="M110 110c0-40 100-40 100 0" fill="none" stroke={design.garmentColour} strokeWidth="14" />
          </g>
        ) : (
          <g>
            <path
              d={
                design.garment === "hoodie"
                  ? "M90 70h140l40 50-30 24v186H80V144L50 120z"
                  : "M100 78h120l36 42-28 22v188H92V142L64 120z"
              }
              fill={design.garmentColour}
            />
            {design.garment === "hoodie" && (
              <path d="M118 78c8-28 76-28 84 0" fill="none" stroke={design.garmentColour} strokeWidth="18" />
            )}
          </g>
        )}
      </svg>

      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transform: `translate(${design.artworkX}px, ${design.artworkY + (showBack ? 12 : chest ? -36 : sleeve ? 8 : 0)}px)`,
        }}
      >
        <div className="flex flex-col items-center" style={{ transform: `scale(${design.artworkScale})` }}>
          {design.artworkDataUrl ? (
            <img src={design.artworkDataUrl} alt="Uploaded artwork" className="max-h-28 max-w-28 object-contain" />
          ) : null}
          {design.text ? (
            <p className="mt-2 text-center text-lg font-semibold" style={{ color: design.printColour, fontFamily: font }}>
              {design.text}
            </p>
          ) : null}
        </div>
      </div>
      <p className="absolute bottom-4 left-0 right-0 text-center text-xs uppercase tracking-[0.18em] text-[#072a4a]/70">
        {design.placement} view
      </p>
    </div>
  );
}
