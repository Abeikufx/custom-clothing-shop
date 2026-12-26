import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = slug.replace(/-/g, " ");
  return pageMetadata(
    `${title} campaign`,
    `Shop the ${title} campaign from MARS & CO.`,
    `/campaigns/${slug}`
  );
}

export default function CampaignLayout({ children }: { children: React.ReactNode }) {
  return children;
}
