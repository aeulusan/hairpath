// Shared schema.org builders. Breadcrumbs tell Google (and answer engines)
// where a page sits in the site; they also earn the breadcrumb SERP display.

export function breadcrumbLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

const BASE = "https://www.hairpath.io";

export function guideBreadcrumbLd(title: string, slug: string) {
  return breadcrumbLd([
    { name: "HairPath", url: `${BASE}/` },
    { name: "Guides", url: `${BASE}/guides` },
    { name: title, url: `${BASE}/guides/${slug}` },
  ]);
}

export function clinicBreadcrumbLd(name: string, slug: string) {
  return breadcrumbLd([
    { name: "HairPath", url: `${BASE}/` },
    { name: "Clinic research", url: `${BASE}/clinics` },
    { name: name, url: `${BASE}/clinics/${slug}` },
  ]);
}
