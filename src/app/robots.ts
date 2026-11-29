import type { MetadataRoute } from "next";

// Public pages crawlable; operator console and APIs are not for indexing.
// AI crawlers are deliberately allowed: being read and cited by answer
// engines is part of the strategy.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/assessment/result/", "/intro/"],
      },
    ],
    sitemap: "https://www.hairpath.io/sitemap.xml",
  };
}
