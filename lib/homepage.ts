export type HomepageSection = {
  id: string;
  label: string;
  visible: boolean;
  order: number;
};

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSection[] = [
  { id: "hero", label: "Hero", visible: true, order: 1 },
  { id: "trust", label: "Trust bar", visible: true, order: 2 },
  { id: "featured", label: "Featured spotlight", visible: true, order: 3 },
  { id: "categories", label: "Categories", visible: true, order: 4 },
  { id: "occasions", label: "Occasions", visible: true, order: 5 },
  { id: "arrivals", label: "New arrivals", visible: true, order: 6 },
  { id: "bestsellers", label: "Best sellers", visible: true, order: 7 },
  { id: "trending", label: "Trending", visible: true, order: 8 },
  { id: "editors", label: "Editor picks", visible: true, order: 9 },
  { id: "recently", label: "Recently viewed", visible: true, order: 10 },
  { id: "recommended", label: "Recommended", visible: true, order: 11 },
  { id: "story", label: "Studio story", visible: true, order: 12 },
  { id: "faq", label: "FAQ", visible: true, order: 13 },
  { id: "newsletter", label: "Newsletter", visible: true, order: 14 },
];

export function normalizeHomepageSections(value: unknown): HomepageSection[] {
  if (!Array.isArray(value) || value.length === 0) return DEFAULT_HOMEPAGE_SECTIONS;
  return value
    .map((item, index) => ({
      id: String((item as HomepageSection).id ?? ""),
      label: String((item as HomepageSection).label ?? (item as HomepageSection).id ?? "Section"),
      visible: (item as HomepageSection).visible !== false,
      order: Number((item as HomepageSection).order ?? index + 1),
    }))
    .filter((item) => item.id)
    .sort((a, b) => a.order - b.order);
}

export function sectionVisible(sections: HomepageSection[], id: string) {
  return sections.find((section) => section.id === id)?.visible !== false;
}
