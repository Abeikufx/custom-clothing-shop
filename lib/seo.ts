export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://marsandco.vercel.app";

export function pageMetadata(title: string, description: string, path = "/") {
  const url = `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "MARS & CO.",
      type: "website" as const,
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
    },
  };
}
