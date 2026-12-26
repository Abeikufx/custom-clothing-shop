import { ShareButtons } from "./share-buttons";

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ShareButtons />
    </>
  );
}
