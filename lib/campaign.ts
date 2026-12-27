export type Campaign = {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  video: string;
};

export const DEFAULT_CAMPAIGN: Campaign = {
  eyebrow: "Coastal campaign",
  title: "MARS & CO.",
  subtitle: "Coastal tailoring, artist capsules, and bespoke commissions — made in Ghana, shipped with care.",
  ctaLabel: "Shop Collection",
  ctaHref: "/collection",
  image: "/hero/campaign.PNG",
  video: "",
};
