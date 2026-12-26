"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/drops";

export function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const start = window.setTimeout(update, 0);
    const id = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, []);

  if (now === null) {
    return <p className="text-sm text-[#2f5270]">Loading countdown…</p>;
  }

  const parts = formatCountdown(target, now);
  if (parts.done) return <p className="text-sm font-medium text-[#0f6a4d]">Live now</p>;

  return (
    <div className="flex gap-2 text-center">
      {[
        ["Days", parts.days],
        ["Hrs", parts.hours],
        ["Min", parts.minutes],
        ["Sec", parts.seconds],
      ].map(([label, value]) => (
        <div key={label} className="min-w-14 rounded-xl bg-[#072a4a] px-2 py-2 text-white">
          <p className="font-serif text-xl">{value}</p>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#b9daf0]">{label}</p>
        </div>
      ))}
    </div>
  );
}
