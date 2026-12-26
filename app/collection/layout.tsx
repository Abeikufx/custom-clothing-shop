import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Collection",
  "Shop the MARS & CO. collection of ready-to-wear, artist merch, and football-inspired pieces.",
  "/collection"
);

export default function CollectionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
