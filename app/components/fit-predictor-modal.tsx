"use client";

import { useState } from "react";
import { predictSize, type FitPreference } from "@/lib/fit";

export function FitPredictorModal({
  onPick,
}: {
  onPick?: (size: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("68");
  const [fit, setFit] = useState<FitPreference>("Regular");
  const [result, setResult] = useState("");

  function predict() {
    const size = predictSize(Number(height), Number(weight), fit);
    setResult(size);
    onPick?.(size);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm underline underline-offset-4"
      >
        Find your size
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#062033]/50 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fit-predictor-title"
            className="w-full max-w-md rounded-3xl bg-[#f7fbfd] p-5 text-[#06243d] shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 id="fit-predictor-title" className="font-serif text-2xl">
                Find your size
              </h2>
              <button type="button" aria-label="Close size finder" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <label className="mt-4 block text-sm">
              Height (cm)
              <input value={height} onChange={(event) => setHeight(event.target.value)} className="mt-2 w-full rounded-xl border px-4 py-3" />
            </label>
            <label className="mt-3 block text-sm">
              Weight (kg)
              <input value={weight} onChange={(event) => setWeight(event.target.value)} className="mt-2 w-full rounded-xl border px-4 py-3" />
            </label>
            <div className="mt-3 flex gap-2">
              {(["Slim", "Regular", "Oversized"] as FitPreference[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFit(option)}
                  className={`rounded-full px-3 py-1.5 text-sm ${fit === option ? "bg-[#072a4a] text-white" : "bg-white"}`}
                >
                  {option}
                </button>
              ))}
            </div>
            <button type="button" onClick={predict} className="mt-4 w-full rounded-full bg-[#0d5ea8] px-4 py-3 text-sm text-white">
              Recommend a size
            </button>
            {result && (
              <p className="mt-3 text-sm">
                We recommend size <strong>{result}</strong> for a {fit.toLowerCase()} fit.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
