import {
  AssessmentCTA,
  Byline,
  DataTable,
  FAQ,
  FaqItem,
  Section,
  Sources,
  TLDR,
  faqJsonLd,
  RelatedGuides,
} from "@/components/guides/ArticleKit";
import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { getGuide, guideMetadata, REVIEWER_LD } from "@/config/guides";
import { guideBreadcrumbLd } from "@/lib/structured-data";
import Link from "next/link";

const guide = getGuide("how-many-grafts-do-i-need")!;

export const metadata = guideMetadata(
  "how-many-grafts-do-i-need",
  "How Many Hair Grafts Do I Need? Norwood-by-Norwood Guide",
);

// First /guides article. GEO-structured: direct answer up top, question-framed
// H2s, a data table, FAQ + FAQPage JSON-LD, every figure attributed inline.
// No named medical reviewer is claimed because none reviewed it — the byline
// says exactly what this is. Honesty is the differentiator here too.

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "How many hairs is 2,000 grafts?",
    a: (
      <p>
        Roughly 4,000 hairs. A graft is a follicular unit containing 1–4 hairs, and the average
        unit carries about 2 — so multiply a graft count by ~2 for the hair count. This is also
        why two quotes for &quot;2,000 grafts&quot; can mean different amounts of hair: a clinic
        that selects more multi-hair units moves more hair with the same graft number.
      </p>
    ),
    aText:
      "Roughly 4,000 hairs. A graft is a follicular unit of 1-4 hairs, averaging about 2 hairs per graft, so multiply the graft count by about 2.",
  },
  {
    q: "Is 5,000 grafts in one session safe?",
    a: (
      <p>
        It&apos;s at the aggressive end. Sessions of roughly 2,500–3,000 grafts are commonly
        cited as the range that avoids visible thinning of the donor area, and very large counts
        are often split across two sessions. &quot;Megasessions&quot; above 4,000 grafts exist,
        but they spend a large share of a finite donor supply in one day — worth questioning,
        especially if your hair loss is still progressing.
      </p>
    ),
    aText:
      "It's at the aggressive end. Sessions of about 2,500-3,000 grafts are commonly cited as the safe range for the donor area, and very large plans are often split across two sessions.",
  },
  {
    q: "Can I run out of donor hair?",
    a: (
      <p>
        Yes. Harvested follicles do not regrow in the donor area, so the supply is a lifetime
        budget, not a renewable resource. A conservative planning estimate puts the safely
        harvestable total at around 6,000–7,000 grafts for a typical head — which is why a plan
        that spends most of it at Norwood 3, with loss still progressing, can leave nothing for
        the crown later.
      </p>
    ),
    aText:
      "Yes. Harvested follicles do not regrow in the donor area. A conservative planning estimate is about 6,000-7,000 safely harvestable grafts in a lifetime for a typical head.",
  },
  {
    q: "Do all transplanted grafts survive?",
    a: (
      <p>
        No — published figures mostly land between 85% and 95% at around 12 months. A review
        covering 7,362 follicular-unit grafts reported 89.7% survival, and a 2017 observational
        study reported 93.1%. Survival depends heavily on how grafts are handled between removal
        and placement, which is one reason who actually performs your surgery matters.
      </p>
    ),
    aText:
      "No. Published figures mostly fall between 85% and 95% survival at about 12 months; a review of 7,362 grafts reported 89.7%.",
  },
  {
    q: "Does a higher graft count mean a denser result?",
    a: (
      <p>
        Not by itself. The visual result depends on where grafts are placed, your hair&apos;s
        thickness and curl, the contrast between your hair and scalp, and how many grafts
        survive. A well-planned 2,500 grafts concentrated where they matter can look better than
        4,000 spread thin — a bigger number is a bigger invoice, not automatically a better
        outcome.
      </p>
    ),
    aText:
      "Not by itself. The result depends on placement, hair caliber, hair-to-scalp contrast, and graft survival - not just the count.",
  },
  {
    q: "How accurate are online graft estimates?",
    a: (
      <p>
        Treat every online figure — including ours — as a planning range, not a quote. Stage
        tables can&apos;t see your hair caliber, density, or donor quality. Photo-based estimates
        narrow the range; only an in-person examination by a doctor, including a look at your
        donor area, produces a number worth scheduling surgery around.
      </p>
    ),
    aText:
      "They are planning ranges, not quotes. Photo-based estimates narrow the range, but only an in-person medical examination produces a reliable number.",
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
    label: "Hair transplantation review (donor-area density) — PubMed 31613520",
    url: "https://pubmed.ncbi.nlm.nih.gov/31613520/",
  },
  {
    label: "Beehner — Review of Studies on Graft Hair Survival",
    url: "https://plasticsurgerykey.com/review-of-studies-on-graft-hair-survival/",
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

export default function GraftsGuidePage() {
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    datePublished: guide.publishedAt,
    dateModified: guide.updatedAt,
    reviewedBy: REVIEWER_LD,
    author: { "@type": "Organization", name: BRAND.name, url: "https://www.hairpath.io/about" },
    publisher: { "@type": "Organization", name: BRAND.name, url: "https://www.hairpath.io" },
    mainEntityOfPage: `https://www.hairpath.io/guides/${guide.slug}`,
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(FAQ_ITEMS)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(guideBreadcrumbLd(guide.title, guide.slug)),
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
          <Link href="/guides" className="underline underline-offset-2 hover:text-emerald-700">
            Guides
          </Link>{" "}
          · {guide.readMinutes} min read
        </p>
        <h1 className="mt-2 font-display text-4xl text-zinc-950 sm:text-5xl">
          How many hair grafts do I need?
        </h1>
        <Byline
          publishedAt={guide.publishedAt}
          updatedAt={guide.updatedAt}
          siteName={BRAND.name}
        />

        <TLDR>
          <p>
            Most people need <strong>1,000–1,600 grafts</strong> for early recession (Norwood
            2–3), <strong>2,000–3,500</strong> for mid-stage loss (Norwood 4–5), and{" "}
            <strong>4,000–6,000+</strong> — often split across two sessions — for advanced loss
            (Norwood 6–7). Your real number depends on your hair&apos;s thickness, your donor
            supply, and how far your loss will still progress, which is why two people at the
            same stage can need very different counts.
          </p>
        </TLDR>

        <Section title="What is a graft, exactly?">
          <p>
            A graft is not a single hair. It&apos;s a <em>follicular unit</em> — a naturally
            occurring bundle of <strong>1 to 4 hairs</strong> that grows together, averaging
            about 2 hairs per unit (StatPearls, NCBI). So a 2,000-graft procedure moves roughly
            4,000 hairs.
          </p>
          <p>
            This matters when comparing quotes: two clinics quoting the same graft count may be
            planning different amounts of actual hair, depending on how many multi-hair units
            your donor area offers and how the surgeon selects them.
          </p>
        </Section>

        <Section title="Graft counts by Norwood stage">
          <p>
            The Norwood scale (1–7) grades male-pattern loss, and graft needs rise with it.
            Published clinic tables disagree in the details, so the ranges below show the spread
            across sources rather than one clinic&apos;s numbers:
          </p>
          <DataTable
            caption="Typical graft ranges by Norwood stage"
            headers={["Norwood stage", "What it looks like", "Typical graft range"]}
            rows={[
              ["2", "Early temple recession", "500–900"],
              ["3", "Clear recession, the first stage most surgeons treat", "1,000–1,600"],
              ["4", "Deeper recession plus a thinning crown", "2,000–2,500"],
              ["5", "Large frontal loss, bridge to crown narrowing", "2,000–3,500"],
              ["6", "Front and crown merged", "4,000–5,500"],
              ["7", "Horseshoe pattern only", "5,000–6,000+, often 2 sessions"],
            ]}
          />
          <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
            Want these ranges adjusted for your hair&apos;s thickness, with hair counts, donor
            budget, and cost per country?{" "}
            <Link
              href="/tools/graft-calculator"
              className="font-medium underline underline-offset-2"
            >
              Try the free graft calculator →
            </Link>
          </p>
          <p>
            The 1,000–1,600 range for Norwood 3 comes from Bernstein Medical&apos;s published
            graft tables; the mid- and late-stage ranges reflect the spread across several
            published clinic tables. Every source that publishes such a table adds the same
            caveat we will: hair characteristics and donor supply move these numbers
            substantially in both directions.
          </p>
        </Section>

        <Section title="Why two people at the same stage need different counts">
          <p>The stage sets the area to cover. Four other factors set the count:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Hair caliber.</strong> Thick hair covers more scalp per graft. Someone with
              coarse, wavy hair may get the coverage at Norwood 4 that a fine-haired person needs
              30–40% more grafts to match.
            </li>
            <li>
              <strong>Hair-to-scalp contrast.</strong> Low contrast (grey hair on light skin)
              hides thinning; high contrast (dark hair, pale scalp) exposes it, demanding more
              density.
            </li>
            <li>
              <strong>Donor density.</strong> The donor zone typically holds 65–85 follicular
              units per cm² (peer-reviewed review, PubMed), but individuals vary widely — and
              your donor sets a hard ceiling no plan can wish away.
            </li>
            <li>
              <strong>Future loss.</strong> If you&apos;re 28 at Norwood 3 and progressing, a
              responsible plan budgets grafts for where your hairline is going, not just where it
              is. This is the factor aggressive quotes most often ignore.
            </li>
          </ul>
        </Section>

        <Section title="Your donor area is a lifetime budget">
          <p>
            Harvested follicles don&apos;t grow back in the donor area (American Hair Loss
            Association) — every graft spent is spent forever. A conservative planning estimate
            puts the safely harvestable lifetime total around <strong>6,000–7,000 grafts</strong>{" "}
            for a typical head, and sessions of roughly <strong>2,500–3,000 grafts</strong> are
            commonly cited as the range that avoids visibly thinning the donor zone.
          </p>
          <p>
            Read those two numbers together and the strategic picture appears: a Norwood 6–7
            restoration can consume an entire lifetime supply. That&apos;s why the right question
            isn&apos;t &quot;how many grafts can I get?&quot; but &quot;how should my finite
            supply be spent across the rest of my life?&quot; — and why the ISHRS FUE guidelines
            emphasize conservative donor management, especially in younger patients.
          </p>
        </Section>

        <Section title="Do all the grafts survive?">
          <p>
            No, and honest planning accounts for it. A review of studies covering 7,362
            follicular-unit grafts found <strong>89.7% survival</strong>; a 2017 observational
            study reported 93.1%, and most published figures land between{" "}
            <strong>85% and 95%</strong> at around 12 months. Survival depends on how grafts are
            handled in the hours between extraction and placement — one reason{" "}
            <Link href="/clinics/who-performs-your-surgery" className="underline underline-offset-2">
              who actually performs your surgery
            </Link>{" "}
            is worth asking before you compare prices.
          </p>
        </Section>

        <Section title="Why quoted graft counts deserve skepticism">
          <p>
            Most clinics price per graft. That&apos;s a reasonable billing model with an
            unreasonable side effect: the person estimating your graft count often earns more
            when the estimate is higher. It doesn&apos;t make every big quote dishonest — but it
            means a graft count is a sales document as well as a medical one.
          </p>
          <p>Three questions keep an estimate honest:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>What will this leave in my donor area for future loss?</li>
            <li>How does the count change if I stabilize my loss with medication first?</li>
            <li>Would a smaller count, better placed, get most of the visual result?</li>
          </ul>
          <p>
            A clinic that engages seriously with those questions is planning your scalp.
            One that won&apos;t is planning your invoice.
          </p>
        </Section>

        <AssessmentCTA />

        <FAQ items={FAQ_ITEMS} />

        <Sources items={SOURCES} />

        <RelatedGuides currentSlug={guide.slug} />

        <Reveal>
          <p className="mt-8 text-xs leading-relaxed text-zinc-400">
            This guide is educational information, not medical advice, a diagnosis, or a
            treatment recommendation. Graft counts, survival rates, and donor estimates are
            population-level figures from the cited sources; your numbers require an in-person
            assessment by a licensed physician. We do not recommend any medication — never start
            or stop one without consulting a doctor.
          </p>
        </Reveal>
      </main>
    </div>
  );
}
