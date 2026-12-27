"use client";

import { useEffect, useSyncExternalStore } from "react";
import { applyOceanTheme, readOceanTheme, type OceanTheme } from "@/lib/theme";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("mars-theme-change", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("mars-theme-change", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function ThemeToggle({ inverted = false }: { inverted?: boolean }) {
  const theme = useSyncExternalStore(subscribe, readOceanTheme, () => "light" as OceanTheme);

  useEffect(() => {
    applyOceanTheme(readOceanTheme());
  }, []);

  return (
    <button
      type="button"
      onClick={() => applyOceanTheme(theme === "deep" ? "light" : "deep")}
      className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium ${
        inverted ? "text-white/90 hover:bg-white/10" : "border border-black/10 bg-white text-[#06243d]"
      }`}
    >
      {theme === "deep" ? "Light Ocean" : "Deep Ocean"}
    </button>
  );
}
