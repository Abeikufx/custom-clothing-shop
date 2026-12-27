"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { StudioPreview } from "@/app/components/studio-preview";
import type { Studio3DHandle, StudioAngle, StudioBackdrop } from "@/app/components/studio-3d-canvas";
import { readDataSaver, subscribeDataSaver } from "@/lib/data-saver";
import type { Placement, StudioDesign } from "@/lib/studio";

const Studio3DCanvas = dynamic(
  () => import("@/app/components/studio-3d-canvas").then((mod) => mod.Studio3DCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-[#072a4a]/70">
        Loading 3D spin preview…
      </div>
    ),
  }
);

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

export function StudioPreviewStage({
  design,
  placement,
  interactive = false,
  readOnly = false,
  onMove,
}: {
  design: StudioDesign;
  placement: Placement;
  interactive?: boolean;
  readOnly?: boolean;
  onMove?: (target: "artwork" | "text", next: { x: number; y: number }) => void;
}) {
  const dataSaver = useSyncExternalStore(subscribeDataSaver, readDataSaver, () => false);
  const webgl = useSyncExternalStore(
    () => () => undefined,
    webglAvailable,
    () => true
  );
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const [spinning, setSpinning] = useState(true);
  const [spinSpeed, setSpinSpeed] = useState(0.7);
  const [backdrop, setBackdrop] = useState<StudioBackdrop>("sky");
  const [angle, setAngle] = useState<StudioAngle>("front");
  const canvasRef = useRef<Studio3DHandle | null>(null);

  const canUse3D = webgl && !dataSaver;
  const show3D = canUse3D && mode === "3d";

  const backdropLabel = useMemo(
    () =>
      ({
        sky: "Sky & Clouds",
        ocean: "Ocean Studio",
        deep: "Deep Ocean",
      })[backdrop],
    [backdrop]
  );

  function downloadSnapshot() {
    const dataUrl = canvasRef.current?.snapshot();
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.download = "mars-3d-spin-mockup.png";
    link.href = dataUrl;
    link.click();
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full bg-white p-1 text-xs">
          <button
            type="button"
            onClick={() => canUse3D && setMode("3d")}
            className={`rounded-full px-3 py-1.5 ${show3D ? "bg-[#072a4a] text-white" : "text-[#072a4a]"}`}
          >
            3D Spin
          </button>
          <button
            type="button"
            onClick={() => setMode("2d")}
            className={`rounded-full px-3 py-1.5 ${!show3D ? "bg-[#072a4a] text-white" : "text-[#072a4a]"}`}
          >
            2D Edit
          </button>
        </div>
        {!canUse3D && (
          <p className="text-[11px] text-[#2f5270]">
            {dataSaver ? "Data Saver is on, so the 2D editor is shown." : "WebGL is unavailable, so the 2D editor is shown."}
          </p>
        )}
      </div>

      {show3D ? (
        <div className="overflow-hidden rounded-[2rem] bg-[#7ec8f5]">
          <div className="relative aspect-[4/5] w-full">
            <Studio3DCanvas
              apiRef={canvasRef}
              design={design}
              spinning={spinning}
              spinSpeed={spinSpeed}
              backdrop={backdrop}
            />
          </div>
          <div className="space-y-2 bg-white/80 p-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSpinning((value) => !value)}
                className="rounded-full bg-[#072a4a] px-3 py-1.5 text-xs text-white"
              >
                {spinning ? "Pause" : "Play"}
              </button>
              {(["front", "back", "left", "right"] as StudioAngle[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={angle === item}
                  onClick={() => {
                    setAngle(item);
                    canvasRef.current?.setAngle(item);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs capitalize ${angle === item ? "bg-[#072a4a] text-white" : "bg-[#e8f4fc]"}`}
                >
                  {item}
                </button>
              ))}
              {!readOnly && (
                <button type="button" onClick={downloadSnapshot} className="rounded-full bg-white px-3 py-1.5 text-xs">
                  Snapshot PNG
                </button>
              )}
            </div>
            <label className="block text-[11px] text-[#2f5270]">
              Spin speed
              <input
                type="range"
                min={0.2}
                max={1.8}
                step={0.1}
                value={spinSpeed}
                onChange={(event) => setSpinSpeed(Number(event.target.value))}
                className="mt-1 w-full"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {([
                ["sky", "Sky & Clouds"],
                ["ocean", "Ocean Studio"],
                ["deep", "Deep Ocean"],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBackdrop(id)}
                  aria-pressed={backdrop === id}
                  className={`rounded-full px-3 py-1.5 text-xs ${backdrop === id ? "bg-[#0d5ea8] text-white" : "bg-[#e8f4fc]"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#2f5270]">
              Drag to orbit, pinch or scroll to zoom. Backdrop: {backdropLabel}.
            </p>
          </div>
        </div>
      ) : (
        <StudioPreview design={design} placement={placement} interactive={interactive} onMove={onMove} />
      )}
    </div>
  );
}
