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

const guide = getGuide("hair-transplant-cost-turkey")!;

export const metadata = guideMetadata(
  "hair-transplant-cost-turkey",
  "Hair Transplant Cost in Turkey: Honest 2026 Numbers",
);

// The highest-volume commercial query in the niche. HairPath tracks no prices
// and sells nothing, so the honest angle is the differentiator: most cost
// comparisons online are written by the cheaper side of the comparison.

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "Why is Turkey so much cheaper for hair transplants?",
    a: (
      <p>
        Mostly economics, not corner-cutting by definition: lower labor and facility costs, a
        weaker lira against the euro and dollar, enormous procedure volume in Istanbul, and
        active government support for medical tourism. The same forces that make the surgery
        cheaper also created a high-volume clinic model — which is where the real quality
        variance lives, not in the country itself.
      </p>
    ),
    aText:
      "Mostly economics: lower labor and facility costs, currency differences, very high procedure volume in Istanbul, and state-supported medical tourism - not inherently lower quality.",
  },
  {
    q: "What does an all-inclusive Turkish package usually include?",
    a: (
      <p>
        Typically the procedure up to a graft maximum, hotel nights, airport and clinic
        transfers, translation, aftercare products, and a follow-up check. Usually <em>not</em>{" "}
        included: flights, extra nights if healing needs them, PRP add-ons sold on site, and —
        the one to read closely — revision policy if growth disappoints.
      </p>
    ),
    aText:
      "Usually the procedure up to a graft cap, hotel, transfers, translation, and aftercare products. Flights, add-ons sold on site, and revision terms are usually not included.",
  },
  {
    q: "Is a $2,000 transplant too cheap to be safe?",
    a: (
      <p>
        Not automatically — the bottom of the legitimate Turkish package range sits near there.
        But at the lowest prices the math only works at very high patient volume, which raises
        the questions that matter more than price: how many procedures run in parallel, and who
        actually performs your surgery. Ask those two questions before comparing another quote.
      </p>
    ),
    aText:
      "Not automatically - legitimate packages start near there - but very low prices usually mean very high volume, so ask how many procedures run in parallel and who performs the surgery.",
  },
  {
    q: "How much would the same surgery cost in the US or UK?",
    a: (
      <p>
        Published figures put US cases at roughly $8,000–35,000 depending on graft count
        ($4–10 per graft), and UK totals around $8,000–14,000. The spread against a
        €2,000–5,000 Turkish package is real even after flights and hotels — which is exactly
        why the comparison content you find online is mostly written by Turkish clinics.
      </p>
    ),
    aText:
      "Published figures: roughly $8,000-35,000 in the US ($4-10 per graft) and $8,000-14,000 in the UK, versus 2,000-5,000 euros for a Turkish package.",
  },
  {
    q: "Does a higher price mean a better result?",
    a: (
      <p>
        Weakly at best. Price tracks location, brand, and demand more tightly than it tracks
        outcomes. A $15,000 US procedure and a €3,500 Istanbul procedure can be performed to
        the same standard — or the same prices can buy very different care. The variables that
        predict results are who performs the surgery, how grafts are handled, and how the plan
        budgets your donor area, none of which appear on an invoice.
      </p>
    ),
    aText:
      "Weakly at best. Price tracks location and brand more than outcomes; who performs the surgery and how grafts are handled predict results better than the invoice.",
  },
  {
    q: "Should I just pick the cheapest clinic?",
    a: (
      <p>
        Price should be the tiebreaker, not the filter. Shortlist on substance first — who
        operates, what documented cases show, how revisions are handled — then let price decide
        between clinics that pass. Starting from the cheapest quote optimizes for the one
        variable that matters least to how your head looks in a year.
      </p>
    ),
    aText:
      "Use price as the tiebreaker, not the filter: shortlist on who operates, documented cases, and revision policy first, then compare prices among clinics that pass.",
  },
];

const SOURCES = [
  {
    label: "Haute Living / HauteMD — FUE hair transplant cost guide (US per-graft and Turkey ranges)",
    url: "https://hauteliving.com/hautemd/costs/fue-hair-transplant-cost",
  },
  {
    label: "Acibadem International — Turkey package anatomy and price ranges",
    url: "https://acibademinternational.com/patient-guides/hair-transplant-cost-in-turkey/",
  },
  {
    label: "Smile Hair Clinic — Turkey cost page (package and per-graft figures)",
    url: "https://www.smilehairclinic.com/en/hair-transplant-turkey-cost/",
  },
  {
    label: "Cosmedica — Turkey price page (package and per-graft figures)",
    url: "https://cosmedica.com/price",
  },
  {
    label: "Vera Clinic — Turkey vs US vs UK cost comparison",
    url: "https://veraclinic.net/hair-transplant-turkey-cost",
  },
];

export default function CostGuidePage() {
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
          How much does a hair transplant cost in Turkey?
        </h1>
        <Byline
          publishedAt={guide.publishedAt}
          updatedAt={guide.updatedAt}
          siteName={BRAND.name}
        />

        <TLDR>
          <p>
            A typical all-inclusive hair transplant package in Turkey costs{" "}
            <strong>€2,000–5,000</strong>, with top-tier clinics reaching $4,000–8,000. The same
            surgery runs roughly <strong>$8,000–35,000 in the US</strong> and $8,000–14,000 in
            the UK, because those markets price per graft ($4–10) while Turkey sells flat
            packages. The price gap is real; the catch is that the package model and the
            high-volume clinic model are the same model — so the money you save buys you the
            job of vetting who actually performs your surgery.
          </p>
        </TLDR>

        <Section title="One honest disclosure before the numbers">
          <p>
            Almost every &quot;Turkey vs US cost&quot; comparison you can find online — including
            most of the sources below — is published by a Turkish clinic with a commercial
            interest in the answer. That doesn&apos;t make the numbers false; the ranges agree
            with each other well enough to be useful. It does mean nobody writing them is
            motivated to dwell on the trade-offs. {BRAND.name} tracks no prices and takes no
            clinic money, so this page can afford to.
          </p>
        </Section>

        <Section title="What the published numbers say">
          <DataTable
            caption="Published hair transplant price ranges by market, 2026"
            headers={["Market", "Pricing model", "Published range"]}
            rows={[
              ["Turkey (typical package)", "All-inclusive, up to a graft cap", "€2,000–5,000"],
              ["Turkey (top-tier clinics)", "Package or per graft (€1–4)", "$4,000–8,000"],
              ["United Kingdom", "Per graft ($3–6)", "$8,000–14,000 total"],
              ["United States", "Per graft ($4–10)", "$8,000–35,000 total"],
            ]}
          />
          <p>
            The ranges compile figures published by Haute Living&apos;s cost guide and the
            Turkey clinic pricing pages cited below. Note the structural difference: Turkish
            packages bundle hotel, transfers, translation, and aftercare into one flat price
            capped at a graft maximum, while UK/US pricing scales linearly with graft count —
            which is why large cases diverge so sharply (a 4,000-graft case at $8 per graft is
            $32,000 before anything else).
          </p>
        </Section>

        <Section title="Why is it so much cheaper?">
          <p>Four compounding reasons, none of which is &quot;the surgeons are worse&quot;:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Labor and facility costs</strong> are a fraction of US/UK levels, and
              hair restoration is labor-intensive — a large FUE case is a full day for a team.
            </li>
            <li>
              <strong>Currency.</strong> Clinics earn euros and dollars while paying costs in
              lira.
            </li>
            <li>
              <strong>Volume.</strong> Istanbul performs more hair transplants than anywhere on
              earth; fixed costs spread across thousands of cases a year.
            </li>
            <li>
              <strong>State-backed medical tourism</strong> keeps the pipeline of international
              patients full.
            </li>
          </ul>
          <p>
            The same volume that lowers the price created the clinic model where several
            procedures run in parallel and technicians do most of the hands-on work under a
            supervising doctor. That model is not automatically bad — but it is the thing the
            price tag doesn&apos;t tell you, and clinics vary enormously within it. Our explainer
            on{" "}
            <Link href="/clinics/who-performs-your-surgery" className="underline underline-offset-2">
              who actually performs your surgery
            </Link>{" "}
            covers the exact questions to ask.
          </p>
        </Section>

        <Section title="What the package price doesn't include">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Flights</strong> — typically €100–400 from Europe, more from North
              America.
            </li>
            <li>
              <strong>Add-ons sold on site</strong>, most commonly PRP sessions pitched the day
              of surgery.
            </li>
            <li>
              <strong>A second session</strong>, if your loss pattern needs more coverage than
              one package&apos;s graft cap delivers — see our guide to{" "}
              <Link href="/guides/how-many-grafts-do-i-need" className="underline underline-offset-2">
                how many grafts you actually need
              </Link>
              .
            </li>
            <li>
              <strong>Revision terms.</strong> The cheapest packages are often vaguest about
              what happens if growth disappoints at month 12. Get the revision policy in
              writing before paying anything.
            </li>
          </ul>
        </Section>

        <Section title="The right way to use the price advantage">
          <p>
            The honest conclusion isn&apos;t &quot;Turkey is a trap&quot; — tens of thousands of
            people get good results there every year at a quarter of the US price. It&apos;s
            that <strong>the discount transfers the vetting work to you</strong>. In a $20,000
            US procedure, the price itself filters the market; in a €2,500 package, your
            research is the filter. Shortlist on who operates and what documented patient cases
            show, confirm the revision policy, and only then let price pick between clinics
            that pass — our{" "}
            <Link href="/clinics" className="underline underline-offset-2">
              clinic research pages
            </Link>{" "}
            exist for exactly that step.
          </p>
        </Section>

        <AssessmentCTA />

        <FAQ items={FAQ_ITEMS} />

        <Sources items={SOURCES} />

        <RelatedGuides currentSlug={guide.slug} />

        <Reveal>
          <p className="mt-8 text-xs leading-relaxed text-zinc-400">
            This guide is educational information, not medical or financial advice. Prices are
            as published by the cited sources in 2026 and change with currency and demand;{" "}
            {BRAND.name} does not track, verify, or negotiate clinic pricing and has no
            financial relationship with any clinic named in the sources. Any procedure decision
            requires an in-person assessment by a licensed physician.
          </p>
        </Reveal>
      </main>
    </div>
  );
}
