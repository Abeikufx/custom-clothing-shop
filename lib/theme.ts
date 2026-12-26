export type OceanTheme = "light" | "deep";

const KEY = "mars-ocean-theme";

export function readOceanTheme(): OceanTheme {
  try {
    return window.localStorage.getItem(KEY) === "deep" ? "deep" : "light";
  } catch {
    return "light";
  }
}

export function applyOceanTheme(theme: OceanTheme) {
  document.documentElement.dataset.theme = theme === "deep" ? "deep" : "light";
  window.localStorage.setItem(KEY, theme);
  window.dispatchEvent(new Event("mars-theme-change"));
}
