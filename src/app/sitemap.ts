import { GUIDES } from "@/config/guides";
import { listClinics, seedClinics } from "@/lib/discover-db";
import type { MetadataRoute } from "next";

const BASE = "https://www.hairpath.io";

export const revalidate = 3600; // clinic list changes rarely

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await seedClinics();
  const clinics = await listClinics();
  return [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/assessment`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/clinics`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/cases`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/clinics/who-performs-your-surgery`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/clinics/methodology`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/guides`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/tools/graft-calculator`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/tools/whats-my-norwood`, changeFrequency: "monthly", priority: 0.9 },
    ...GUIDES.map((g) => ({
      url: `${BASE}/guides/${g.slug}`,
      lastModified: new Date(`${g.updatedAt}T00:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${BASE}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/how-its-built`, changeFrequency: "monthly", priority: 0.4 },
    ...clinics.map((c) => ({
      url: `${BASE}/clinics/${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
