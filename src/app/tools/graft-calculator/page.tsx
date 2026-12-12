import {
  FAQ,
  FaqItem,
  Section,
  Sources,
  faqJsonLd,
  formatGuideDate,
} from "@/components/guides/ArticleKit";
import GraftCalculator from "@/components/tools/GraftCalculator";
import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { REVIEWER, REVIEWER_LD } from "@/config/guides";
import { breadcrumbLd } from "@/lib/structured-data";
import type { Metadata } from "next";
import Link from "next/link";

// First entry in /tools: interactive assets earn links and rank for tool
// queries in a way articles don't. All figures come from the grafts guide —
// the calculator is arithmetic on published ranges, and the page says so.

const PUBLISHED_AT = "2026-12-12";
const URL = "https://www.hairpath.io/tools/graft-calculator";
const TITLE = "Hair Graft Calculator: Estimate Grafts by Norwood Stage";
const DESCRIPTION =
  "Free graft calculator — pick your Norwood stage and hair thickness to get a sourced graft range, hair count, donor-budget share, and cost by country.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    siteName: BRAND.name,
    type: "website",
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
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "How accurate is this graft calculator?",
    a: (
      <p>
        It&apos;s a planning range, not a quote. The calculator applies published stage tables
        and a caliber adjustment — it cannot see your donor density, hairline design, or how far
        your loss will progress. A photo-based assessment narrows the range; only an in-person
        examination by a doctor, including your donor area, produces a number worth scheduling
        surgery around.
      </p>
    ),
    aText:
      "It's a planning range, not a quote. It applies published stage tables and a hair-caliber adjustment; a photo-based assessment narrows the range, and only an in-person medical examination produces a reliable number.",
  },
  {
    q: "Why does hair thickness change the graft count?",
    a: (
      <p>
        Coverage is visual, not numerical. Thick or curly hair shades more scalp per graft, while
        fine hair may need 30–40% more grafts for the same visual density. That&apos;s why two
        people at the same Norwood stage can receive honestly different plans.
      </p>
    ),
    aText:
      "Coverage is visual: thick or curly hair shades more scalp per graft, while fine hair may need 30-40% more grafts for the same visual density.",
  },
  {
    q: "How many hairs is my graft count?",
    a: (
      <p>
        Multiply by roughly 2. A graft is a follicular unit of 1–4 hairs averaging about 2, so
        2,000 grafts moves roughly 4,000 hairs. Two quotes for the same graft count can mean
        different amounts of hair depending on how many multi-hair units are selected.
      </p>
    ),
    aText:
      "Multiply by roughly 2: a graft is a follicular unit of 1-4 hairs averaging about 2, so 2,000 grafts is roughly 4,000 hairs.",
  },
  {
    q: "Does a higher graft count mean a better result?",
    a: (
      <p>
        No. The result depends on placement, hair caliber, hair-to-scalp contrast, and graft
        survival (published figures: mostly 85–95% at 12 months). A well-placed 2,500 can beat a
        thinly spread 4,000 — and since most clinics price per graft, a bigger estimate is a
        bigger invoice, not automatically a better outcome.
      </p>
    ),
    aText:
      "No. The result depends on placement, hair caliber, contrast, and graft survival (mostly 85-95% published). A bigger per-graft-priced estimate is a bigger invoice, not automatically a better outcome.",
  },
];

const SOURCES = [
  {
    label: "Bernstein Medical — Graft Numbers (grafts per Norwood class)",
    url: "https://www.bernsteinmedical.com/hair-transplant/basics/graft-numbers/",
  },
  {
    label: "Hair Transplantation — StatPearls, NCBI Bookshelf",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK547740/",
  },
  {
    label: "American Hair Loss Association — Donor Area Management",
    url: "https://www.americanhairloss.org/understanding-donor-area-management-in-hair-transplant-surgery/",
  },
  {
    label: "ISHRS — FUE Research Committee Guidelines (2019)",
    url: "https://www.ishrs.org/wp-content/uploads/2019/08/July-15-2019-FUE-Guidelines.pdf",
  },
];

export default function GraftCalculatorPage() {
  const appLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "HairPath Graft Calculator",
    url: URL,
    description: DESCRIPTION,
    applicationCategory: "HealthApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    datePublished: PUBLISHED_AT,
    reviewedBy: REVIEWER_LD,
    publisher: { "@type": "Organization", name: BRAND.name, url: "https://www.hairpath.io" },
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(FAQ_ITEMS)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbLd([
              { name: "HairPath", url: "https://www.hairpath.io/" },
              { name: "Hair graft calculator", url: URL },
            ]),
          ),
        }}
      />

      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
        <Link
          href="/assessment"
          className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Free assessment
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <p className="text-sm text-zinc-500">
          Free tool ·{" "}
          <Link href="/guides" className="underline underline-offset-2 hover:text-emerald-700">
            Guides
          </Link>
        </p>
        <h1 className="mt-2 font-display text-4xl text-zinc-950 sm:text-5xl">
          Hair graft calculator
        </h1>
        <div className="mt-3 space-y-1 text-sm text-zinc-500">
          <p>
            Published {formatGuideDate(PUBLISHED_AT)} · Figures from our{" "}
            <Link
              href="/guides/how-many-grafts-do-i-need"
              className="underline underline-offset-2"
            >
              graft-count guide
            </Link>
          </p>
          <p>
            Medically reviewed by{" "}
            <span className="font-medium text-zinc-700">{REVIEWER.name}</span> —{" "}
            {REVIEWER.role.toLowerCase()},{" "}
            <Link href="/clinics/ulusan-clinic" className="underline underline-offset-2">
              {REVIEWER.clinic}
            </Link>{" "}
            <span className="text-zinc-400">
              (founder-affiliated —{" "}
              <Link href="/about" className="underline underline-offset-2">
                disclosure
              </Link>
              )
            </span>
          </p>
        </div>

        <p className="mt-4 text-[15px] leading-relaxed text-zinc-700">
          Pick the hair-loss pattern closest to yours and your hair&apos;s thickness. You get a
          graft range from published surgical tables, what it means in hairs, how much of your
          lifetime donor supply it spends, and what it costs per country — with the assumptions
          shown, because a graft count is a sales document as well as a medical one.
        </p>

        <GraftCalculator />

        <Section title="How the calculator works">
          <p>
            The stage ranges come from published graft tables — Bernstein Medical&apos;s
            Norwood-by-Norwood numbers and the spread across clinic tables our{" "}
            <Link
              href="/guides/how-many-grafts-do-i-need"
              className="underline underline-offset-2"
            >
              graft-count guide
            </Link>{" "}
            compiles. The caliber adjustment applies the published 30–40% penalty for fine hair
            (we use +30%) and an approximate −15% credit for coarse or curly hair. Hair counts
            multiply grafts by the ~2-hairs-per-unit average (StatPearls). The donor-supply bar
            compares your range against the conservative ~6,000–7,000-graft lifetime estimate,
            since harvested follicles don&apos;t grow back. Cost rows multiply your range by
            published per-graft rates from our{" "}
            <Link
              href="/guides/hair-transplant-cost-turkey"
              className="underline underline-offset-2"
            >
              Turkey cost guide
            </Link>
            .
          </p>
          <p>
            What it can&apos;t do: see your donor density, your hair-to-scalp contrast, or where
            your loss is heading. Treat every output as the start of a conversation with a
            doctor, not the end of one.
          </p>
        </Section>

        <FAQ items={FAQ_ITEMS} />

        <Sources items={SOURCES} />

        <Reveal>
          <p className="mt-8 text-xs leading-relaxed text-zinc-400">
            This calculator is educational information, not medical advice, a diagnosis, or a
            treatment recommendation. Graft counts, survival rates, donor estimates, and prices
            are population-level figures from the cited sources; your numbers require an
            in-person assessment by a licensed physician. We do not recommend any medication —
            never start or stop one without consulting a doctor.
          </p>
        </Reveal>
      </main>
    </div>
  );
}
