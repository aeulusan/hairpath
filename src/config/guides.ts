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
    slug: "hair-transplant-cost-turkey",
    title: "How Much Does a Hair Transplant Cost in Turkey?",
    question: "How much does a hair transplant cost in Turkey?",
    description:
      "Typical Turkish packages run €2,000–5,000 all-inclusive vs $8,000–35,000+ in the US. Why it's cheaper, what packages hide, and the real trade-offs.",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    readMinutes: 8,
  },
  {
    slug: "norwood-3-do-i-need-a-transplant",
    title: "Norwood 3: Do You Actually Need a Transplant Yet?",
    question: "I'm Norwood 3 — do I need a hair transplant or medication?",
    description:
      "Often not yet. Why stabilizing loss first usually beats early surgery at Norwood 3, what the medication studies actually report, and when surgery makes sense.",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    readMinutes: 8,
  },
  {
    slug: "fue-vs-dhi",
    title: "FUE vs DHI: What's Actually Different?",
    question: "What is the difference between FUE and DHI hair transplants?",
    description:
      "DHI is FUE with an implanter pen — extraction is identical, only placement differs. What the pen changes, what it doesn't, and why surgeon skill matters more.",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    readMinutes: 7,
  },
  {
    slug: "how-many-grafts-do-i-need",
    title: "How Many Hair Grafts Do I Need?",
    question: "How many grafts do I need for my hair transplant?",
    description:
      "Graft counts by Norwood stage — 1,000–1,600 for early recession, 2,000–3,500 mid-stage, 4,000–6,000+ advanced — and why your real number differs.",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-12",
    readMinutes: 9,
  },
  {
    slug: "what-people-actually-pay-for-a-hair-transplant",
    title: "What People Actually Paid for Hair Transplants: 42 Patient Reports",
    question: "How much do people actually pay for a hair transplant?",
    description:
      "42 patient-reported prices: Turkey packages cluster at €2,900–4,600 paid, Turkey's premium tier €8,000–12,500, US $10,000–13,000, Canada up to $30,000.",
    publishedAt: "2026-12-12",
    updatedAt: "2026-12-12",
    readMinutes: 10,
  },
];

// (Data study: the table itself is rendered from src/config/cost-study.json —
// the same file is published on GitHub as the citable dataset.)
export function getGuide(slug: string): GuideMeta | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

// Medical reviewer for guide content. The affiliation is disclosed wherever
// the name appears: she performs surgery at the founder-affiliated clinic.
export const REVIEWER = {
  name: "Dr. Sibel Ulusan, MD",
  role: "Hair restoration surgeon",
  clinic: "Ulusan Clinic",
};

/** schema.org Person for Article.reviewedBy. */
export const REVIEWER_LD = {
  "@type": "Person",
  name: REVIEWER.name,
  jobTitle: REVIEWER.role,
  worksFor: { "@type": "MedicalClinic", name: REVIEWER.clinic },
};

/** Shared per-article metadata: canonical + OpenGraph article + Twitter card. */
export function guideMetadata(slug: string, metaTitle: string) {
  const g = getGuide(slug)!;
  const url = `https://www.hairpath.io/guides/${g.slug}`;
  return {
    title: metaTitle,
    description: g.description,
    alternates: { canonical: url },
    openGraph: {
      title: metaTitle,
      description: g.description,
      url,
      siteName: "HairPath",
      type: "article" as const,
      publishedTime: `${g.publishedAt}T00:00:00Z`,
      modifiedTime: `${g.updatedAt}T00:00:00Z`,
      authors: ["HairPath Research"],
      // A segment's own openGraph replaces the inherited one, which drops the
      // root file-based image — so reference it explicitly.
      images: [
        {
          url: "https://www.hairpath.io/opengraph-image",
          width: 1200,
          height: 630,
          alt: "HairPath — free AI hair loss assessment and neutral clinic research",
        },
      ],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: metaTitle,
      description: g.description,
    },
  };
}
