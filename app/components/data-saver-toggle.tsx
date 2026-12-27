"use client";

import { useSyncExternalStore } from "react";
import { readDataSaver, saveDataSaver, subscribeDataSaver } from "@/lib/data-saver";

export function DataSaverToggle({ inverted = false }: { inverted?: boolean }) {
  const enabled = useSyncExternalStore(subscribeDataSaver, readDataSaver, () => false);

  return (
    <button
      type="button"
      aria-pressed={enabled}
      onClick={() => saveDataSaver(!enabled)}
      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs ${
        inverted ? "border border-white/20 text-white" : "border border-[#0d6e8a]/20"
      }`}
    >
      {enabled ? "Data saver on" : "Data saver"}
    </button>
  );
}
