// Registry of published guides. The index page, sitemap, and cross-links all
// read from here so adding an article is: write the page, add one entry.

export interface GuideMeta {
  slug: string;
  title: string;
  question: string; // the real query the guide answers, used as the index hook
  description: string; // meta description, ≤155 chars
  publishedAt: string; // ISO date
  updatedAt: string; // ISO date
  readMinutes: number;
}

export const GUIDES: GuideMeta[] = [
  {
    slug: "how-many-grafts-do-i-need",
    title: "How Many Hair Grafts Do I Need?",
    question: "How many grafts do I need for my hair transplant?",
    description:
      "Graft counts by Norwood stage — 1,000–1,600 for early recession, 2,000–3,500 mid-stage, 4,000–6,000+ advanced — and why your real number differs.",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    readMinutes: 9,
  },
];

export function getGuide(slug: string): GuideMeta | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
