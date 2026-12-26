"use client";

import { useEffect } from "react";
import { applyOceanTheme, readOceanTheme } from "@/lib/theme";

export function ThemeBoot() {
  useEffect(() => {
    applyOceanTheme(readOceanTheme());
  }, []);
  return null;
}
