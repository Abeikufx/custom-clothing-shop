import { Suspense } from "react";
import { RecentlyViewed } from "./recently-viewed";
import { ShareButtons } from "./share-buttons";

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <RecentlyViewed />
      </Suspense>
      <ShareButtons />
    </>
  );
}
