import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "MARS Drops",
  "Scheduled MARS & CO. launches, limited editions, and flash sales.",
  "/drops"
);

export default function DropsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
