"use client";

import { useState } from "react";

const ROWS = [
  { size: "S", chestCm: 96, waistCm: 80, lengthCm: 70 },
  { size: "M", chestCm: 102, waistCm: 86, lengthCm: 72 },
  { size: "L", chestCm: 108, waistCm: 92, lengthCm: 74 },
  { size: "XL", chestCm: 114, waistCm: 98, lengthCm: 76 },
  { size: "2XL", chestCm: 120, waistCm: 104, lengthCm: 78 },
];

function inches(cm: number) {
  return (cm / 2.54).toFixed(1);
}

export function SizeGuideModal() {
  const [open, setOpen] = useState(false);
  const [unit, setUnit] = useState<"cm" | "in">("cm");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm underline underline-offset-4"
      >
        Size guide
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062033]/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Size guide</h2>
              <button type="button" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setUnit("cm")}
                className={`rounded-full px-3 py-1 text-sm ${unit === "cm" ? "bg-[#0d6e8a] text-white" : "bg-[#eef6f9]"}`}
              >
                Centimetres
              </button>
              <button
                type="button"
                onClick={() => setUnit("in")}
                className={`rounded-full px-3 py-1 text-sm ${unit === "in" ? "bg-[#0d6e8a] text-white" : "bg-[#eef6f9]"}`}
              >
                Inches
              </button>
            </div>
            <table className="mt-4 w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2">Size</th>
                  <th>Chest</th>
                  <th>Waist</th>
                  <th>Length</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.size} className="border-b border-[#d7eef4]">
                    <td className="py-2 font-medium">{row.size}</td>
                    <td>{unit === "cm" ? row.chestCm : inches(row.chestCm)}</td>
                    <td>{unit === "cm" ? row.waistCm : inches(row.waistCm)}</td>
                    <td>{unit === "cm" ? row.lengthCm : inches(row.lengthCm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-[#4d6a78]">
              Measurements are garment guides. Message the studio for a custom fit.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
