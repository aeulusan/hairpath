import seedData from "@/config/seed-clinics.json";

// Entity check for forum/Reddit threads. A search hit is not evidence a thread
// is about a clinic: search engines fuzzy-match ("medicalhair" returned any
// thread saying "medical hair"), so the thread is filed under a clinic only
// when the text we hold names that clinic. Precision over recall — a thread
// that never names the clinic in its title or excerpt is left out, because
// neither we nor a reader skimming the list could tell why it is there.

/** Lowercase, drop markup/entities, fold diacritics (Turkish included), and
 * reduce punctuation to spaces so "Dr.Wong" and "Dr. Wong" compare equal. */
export function foldText(s: string | null | undefined): string {
  return (s ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;|&quot;/g, " ")
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9&]+/g, " ")
    .trim();
}

interface SeedClinic {
  slug: string;
  name: string;
  aliases?: string[];
  matchTerms?: string[];
}

/** `matchTerms` from the seed file when curated; otherwise aliases plus the
 * parts of a "Name | Brand" clinic name. Curated terms exist because the
 * fallback can be too loose (a brand that is also a common phrase) or too
 * tight (forums say "HLC", not "HLC Hairline Clinic"). */
function termsFor(c: SeedClinic): string[] {
  const raw = c.matchTerms?.length
    ? c.matchTerms
    : [...(c.aliases ?? []), ...c.name.split(/[|/]/)];
  return [...new Set(raw.map(foldText).filter((t) => t.length >= 3))];
}

const termsBySlug = new Map<string, string[]>(
  (seedData.clinics as SeedClinic[]).map((c) => [c.slug, termsFor(c)]),
);

const regexBySlug = new Map<string, RegExp>(
  [...termsBySlug].map(([slug, terms]) => [
    slug,
    new RegExp(
      `(^| )(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})( |$)`,
    ),
  ]),
);

export function clinicMatchTerms(slug: string): string[] {
  return termsBySlug.get(slug) ?? [];
}

/** True when any of the texts names the clinic as a whole word or phrase.
 * A clinic missing from the seed file can't be judged, so it passes. */
export function mentionsClinic(slug: string, ...texts: (string | null | undefined)[]): boolean {
  const re = regexBySlug.get(slug);
  if (!re) return true;
  return re.test(foldText(texts.filter(Boolean).join(" ")));
}
