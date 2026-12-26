"use client";

import { useRef } from "react";
import {
  STUDIO_FONTS,
  clampRotation,
  clampScale,
  isSideActive,
  type Placement,
  type StudioDesign,
} from "@/lib/studio";

type DragTarget = "artwork" | "text";

export function StudioPreview({
  design,
  placement,
  interactive = false,
  compact = false,
  onMove,
}: {
  design: StudioDesign;
  placement?: Placement;
  interactive?: boolean;
  compact?: boolean;
  onMove?: (target: DragTarget, next: { x: number; y: number }) => void;
}) {
  const view = placement ?? design.placement;
  const side = design.sides[view];
  const font = STUDIO_FONTS.find((item) => item.id === side.font)?.family ?? "sans-serif";
  const showBack = view === "Back";
  const chest = view === "Left Chest";
  const sleeve = view.includes("Sleeve");
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ target: DragTarget; startX: number; startY: number; originX: number; originY: number } | null>(null);

  function startDrag(target: DragTarget, event: React.PointerEvent) {
    if (!interactive || !onMove) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragRef.current = {
      target,
      startX: event.clientX,
      startY: event.clientY,
      originX: target === "artwork" ? side.artworkX : side.textX,
      originY: target === "artwork" ? side.artworkY : side.textY,
    };
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!dragRef.current || !onMove) return;
    const dx = event.clientX - dragRef.current.startX;
    const dy = event.clientY - dragRef.current.startY;
    onMove(dragRef.current.target, {
      x: Math.round(dragRef.current.originX + dx),
      y: Math.round(dragRef.current.originY + dy),
    });
  }

  function endDrag() {
    dragRef.current = null;
  }

  return (
    <div
      ref={canvasRef}
      className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-[2rem] bg-[#d6ebf8] touch-none"
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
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
            {showBack && <path d="M150 92h20v18h-20z" fill="rgba(255,255,255,0.18)" />}
          </g>
        )}
      </svg>

      {side.artworkDataUrl ? (
        <img
          src={side.artworkDataUrl}
          alt={`${view} artwork`}
          onPointerDown={(event) => startDrag("artwork", event)}
          className={`absolute left-1/2 top-1/2 object-contain ${compact ? "max-h-12 max-w-12" : "max-h-28 max-w-28"} ${interactive ? "cursor-grab" : ""}`}
          style={{
            transform: `translate(calc(-50% + ${side.artworkX + (chest ? -28 : sleeve ? 36 : 0)}px), calc(-50% + ${side.artworkY + (showBack ? 12 : chest ? -36 : 0)}px)) scale(${clampScale(side.artworkScale)}) rotate(${clampRotation(side.artworkRotation)}deg)`,
          }}
        />
      ) : null}

      {side.text ? (
        <p
          onPointerDown={(event) => startDrag("text", event)}
          className={`absolute left-1/2 top-[46%] z-10 max-w-[62%] break-words text-center font-semibold leading-tight ${compact ? "text-[10px]" : "text-lg"} ${interactive ? "cursor-grab" : ""}`}
          style={{
            color: side.printColour,
            fontFamily: font,
            transform: `translate(calc(-50% + ${side.textX}px), calc(-50% + ${side.textY + (showBack ? 12 : chest ? -20 : 0)}px)) scale(${clampScale(side.textScale)}) rotate(${clampRotation(side.textRotation)}deg)`,
          }}
        >
          {side.text}
        </p>
      ) : null}

      {!isSideActive(side) && (
        <p className={`absolute inset-x-3 top-[58%] z-10 text-center text-[#072a4a]/70 ${compact ? "text-[9px]" : "text-xs"}`}>
          Add artwork or text for the {view.toLowerCase()}
        </p>
      )}

      <p className={`absolute bottom-3 left-0 right-0 z-10 text-center uppercase tracking-[0.18em] text-[#072a4a]/70 ${compact ? "text-[9px]" : "text-xs"}`}>
        {view} view
      </p>
    </div>
  );
}
