import {
  FAQ,
  FaqItem,
  Section,
  Sources,
  faqJsonLd,
  formatGuideDate,
} from "@/components/guides/ArticleKit";
import NorwoodSelfCheck from "@/components/tools/NorwoodSelfCheck";
import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { REVIEWER, REVIEWER_LD } from "@/config/guides";
import { breadcrumbLd } from "@/lib/structured-data";
import type { Metadata } from "next";
import Link from "next/link";

// Second /tools entry. "What's my Norwood?" is the most-asked recurring
// question in hair-loss communities — this page is built to be the answer
// other people link, so it must earn that: honest per-stage guidance, no
// upsell, the assessment offered as the better measurement, not a gate.

const PUBLISHED_AT = "2026-12-12";
const URL = "https://www.hairpath.io/tools/whats-my-norwood";
const TITLE = "What's My Norwood? Self-Check Your Hair Loss Stage";
const DESCRIPTION =
  "Free Norwood scale self-check — pick the pattern closest to yours from stage diagrams and get an honest read: what the stage means and what people usually do about it.";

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
    q: "How reliable is a Norwood self-check?",
    a: (
      <p>
        Directional, not diagnostic. The temples you can see in a mirror; the crown you
        can&apos;t, and it&apos;s the zone people most often mis-grade. Photos — especially a
        top-down shot — grade far better, and an in-person examination settles it. Treat any
        self-check result, including this one, as a starting point.
      </p>
    ),
    aText:
      "Directional, not diagnostic. The crown is a literal blind spot in a mirror; photos grade better and an in-person examination settles it.",
  },
  {
    q: "Mature hairline or Norwood 2 — how do I tell?",
    a: (
      <p>
        By change over time, not by shape. Most hairlines settle somewhat after the teens, and
        that settling can look exactly like early recession in a single photo. Take front and
        top photos in consistent light and compare them a year apart: a mature hairline holds
        its new position, progressive loss keeps moving.
      </p>
    ),
    aText:
      "By change over time, not shape. Take front and top photos a year apart: a mature hairline holds its position, progressive loss keeps moving.",
  },
  {
    q: "Which Norwood stage needs a hair transplant?",
    a: (
      <p>
        None of them <em>needs</em> one — it&apos;s always elective. Stage 3 is where the
        classification starts counting the pattern as balding and where surgeons start
        considering candidates; at earlier stages the usual advice is stabilizing with
        medication first, and at stages 6–7 the limiting factor becomes donor supply rather
        than willingness.
      </p>
    ),
    aText:
      "No stage needs one - it's elective. Stage 3 is where surgeons start considering candidates; earlier stages usually mean stabilizing first, and at 6-7 donor supply becomes the limit.",
  },
  {
    q: "Can my Norwood stage keep progressing after a transplant?",
    a: (
      <p>
        Yes. A transplant moves hair; it doesn&apos;t stop the loss process in the hair around
        it. Native hair can keep thinning to the pattern your genetics were heading for, which
        is why responsible plans budget grafts for where your hairline is going — and why
        stabilization is discussed before surgery, not after.
      </p>
    ),
    aText:
      "Yes. A transplant moves hair but doesn't stop native loss, which is why responsible plans budget for future progression.",
  },
];

const SOURCES = [
  {
    label: "Norwood OT — Male pattern baldness: classification and incidence, South Med J (1975)",
    url: "https://pubmed.ncbi.nlm.nih.gov/1188424/",
  },
  {
    label: "Hair Transplantation — StatPearls, NCBI Bookshelf",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK547740/",
  },
  {
    label: "Bernstein Medical — Graft Numbers (grafts per Norwood class)",
    url: "https://www.bernsteinmedical.com/hair-transplant/basics/graft-numbers/",
  },
];

export default function WhatsMyNorwoodPage() {
  const appLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "HairPath Norwood Self-Check",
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
              { name: "What's my Norwood?", url: URL },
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
          What&apos;s my Norwood?
        </h1>
        <div className="mt-3 space-y-1 text-sm text-zinc-500">
          <p>Published {formatGuideDate(PUBLISHED_AT)} · Based on the Norwood (1975) classification</p>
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
          The Norwood scale grades male-pattern hair loss from 1 (no loss) to 7 (horseshoe
          only). Pick the top-view pattern closest to yours below and you&apos;ll get a plain
          read on the stage: what it means, what people at that stage usually weigh, and the
          published graft range if surgery ever enters the picture — including the stages where
          the honest answer is &quot;do nothing yet.&quot;
        </p>

        <NorwoodSelfCheck />

        <Section title="How to actually check your pattern">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Temples:</strong> look straight into a mirror with your hair pushed back
              and dry — wet hair exaggerates every stage.
            </li>
            <li>
              <strong>Crown:</strong> you cannot see it directly, and bathroom-mirror gymnastics
              under-grade it. Hold your phone above and behind your head and take a photo in
              daylight.
            </li>
            <li>
              <strong>Progression:</strong> one look tells you the stage; only comparison tells
              you the trend. Retake the same photos, same light, every 6–12 months — the trend
              is what actually decides whether to act.
            </li>
          </ul>
        </Section>

        <Section title="What this self-check can't do">
          <p>
            It can&apos;t see diffuse thinning (loss spread evenly rather than patterned), can&apos;t
            distinguish a mature hairline from early progressive recession in a single look, and
            can&apos;t grade women&apos;s hair loss — the Norwood scale was built from male
            patterns; female-pattern loss uses different classifications entirely. If what you
            see in the mirror doesn&apos;t match any diagram, that itself is worth a
            dermatologist visit rather than a guess.
          </p>
        </Section>

        <FAQ items={FAQ_ITEMS} />

        <Sources items={SOURCES} />

        <Reveal>
          <p className="mt-8 text-xs leading-relaxed text-zinc-400">
            This self-check is educational information, not medical advice, a diagnosis, or a
            treatment recommendation. Stage descriptions and graft ranges are population-level
            figures from the cited sources; your situation requires an in-person assessment by a
            licensed physician. We do not recommend any medication — never start or stop one
            without consulting a doctor.
          </p>
        </Reveal>
      </main>
    </div>
  );
}
