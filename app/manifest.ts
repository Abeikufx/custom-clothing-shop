import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MARS & CO.",
    short_name: "MARS & CO.",
    description: "Coastal clothing, artist merch, and custom prints made in Ghana.",
    start_url: "/",
    display: "standalone",
    background_color: "#d6ebf8",
    theme_color: "#0ea5e9",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
