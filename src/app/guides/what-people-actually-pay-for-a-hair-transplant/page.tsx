import {
  AssessmentCTA,
  Byline,
  DataTable,
  FAQ,
  FaqItem,
  RelatedGuides,
  Section,
  TLDR,
  faqJsonLd,
} from "@/components/guides/ArticleKit";
import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import STUDY from "@/config/cost-study.json";
import { getGuide, guideMetadata, REVIEWER_LD } from "@/config/guides";
import { guideBreadcrumbLd } from "@/lib/structured-data";
import Link from "next/link";

const guide = getGuide("what-people-actually-pay-for-a-hair-transplant")!;

export const metadata = guideMetadata(
  "what-people-actually-pay-for-a-hair-transplant",
  "Hair Transplant Cost: What 42 Real Patients Actually Paid",
);

// The data study. Unlike the published-ranges cost guide, every number here
// is one person stating what they paid, in public, with the thread linked.
// The table renders from src/config/cost-study.json — the same file is the
// published dataset, so the article can never drift from its data.

interface Entry {
  clinic: string;
  country: string;
  market: string;
  price: number;
  currency: string | null;
  allInclusive: boolean | null;
  grafts: number | null;
  year: number;
  source: string;
  url: string;
  note?: string;
  founderAffiliated?: boolean;
}

const ENTRIES = STUDY.entries as Entry[];

const SYMBOL: Record<string, string> = { EUR: "€", GBP: "£", USD: "$", INR: "₹", MXN: "MX$" };

function fmtPrice(e: Entry) {
  const sym = e.currency ? (SYMBOL[e.currency] ?? `${e.currency} `) : "$";
  const star = e.currency ? "" : "*";
  return `${sym}${e.price.toLocaleString("en-US")}${star}`;
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

// Package-tier Turkey medians by currency, 2022 or later (older prices are
// shown in the table but kept out of the headline stats).
const recentPackage = ENTRIES.filter((e) => e.market === "turkey-package" && e.year >= 2022);
const medEur = median(recentPackage.filter((e) => e.currency === "EUR").map((e) => e.price));
const medGbp = median(recentPackage.filter((e) => e.currency === "GBP").map((e) => e.price));

const MARKETS: { key: string; title: string; blurb: string }[] = [
  {
    key: "turkey-package",
    title: "Turkey — package-priced clinics",
    blurb:
      "Flat price up to a graft cap, usually bundling hotel, transfers, and aftercare. This is the tier the famous ads come from.",
  },
  {
    key: "turkey-premium",
    title: "Turkey — premium / per-graft clinics",
    blurb:
      "Doctor-led practices pricing per graft. Same country, same city sometimes — two to four times the package price.",
  },
  { key: "india", title: "India", blurb: "" },
  { key: "mexico", title: "Mexico", blurb: "" },
  { key: "pakistan", title: "Pakistan", blurb: "" },
  { key: "us", title: "United States", blurb: "" },
  {
    key: "canada",
    title: "Canada",
    blurb:
      "All six reports are one celebrated practice, which is itself informative about who posts on forums.",
  },
];

function marketRows(key: string) {
  return ENTRIES.filter((e) => e.market === key).map((e) => [
    <span key="c">
      {e.clinic}
      {e.founderAffiliated && (
        <span className="text-violet-600" title="Founder-affiliated clinic — see disclosure">
          {" "}
          †
        </span>
      )}
    </span>,
    String(e.year),
    e.grafts ? e.grafts.toLocaleString("en-US") : "—",
    <span key="p">
      {fmtPrice(e)}
      {e.allInclusive === true ? " (all-incl.)" : e.allInclusive === false ? " (surgery only)" : ""}
      {e.note ? <span className="block text-xs text-zinc-400">{e.note}</span> : null}
    </span>,
    <a
      key="s"
      href={e.url}
      target="_blank"
      rel="nofollow noopener"
      className="underline underline-offset-2 hover:text-emerald-700"
    >
      {e.source}
    </a>,
  ]);
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "Are these prices verified?",
    a: (
      <p>
        No — and nobody&apos;s are. Each number is what one patient stated in a public post,
        linked so you can read it in context. We removed duplicates and anything we couldn&apos;t
        attribute, but we can&apos;t audit receipts. What makes the set useful is that none of
        these people were selling anything when they wrote the number down — unlike every price
        list in this industry.
      </p>
    ),
    aText:
      "No. Each number is what one patient stated publicly, linked to its thread. Duplicates and unattributable rows were removed, but receipts can't be audited.",
  },
  {
    q: "Why do people pay more than the advertised €1,990 packages?",
    a: (
      <p>
        Because the advertised price is an entry point, not a median. In these reports the
        package tier clusters around €2,900–4,600 actually paid: bigger graft counts, named-doctor
        upgrades, &quot;diamond&quot; tiers, and add-ons like PRP move the real invoice up. One
        patient here describes ending at €3,500 under &quot;massive pressure&quot; to buy extras.
      </p>
    ),
    aText:
      "Advertised prices are entry points. Reported paid prices cluster around 2,900-4,600 euros: larger graft counts, named-doctor upgrades, tiers and add-ons move the real invoice up.",
  },
  {
    q: "Is the cheapest option the worst and the dearest the best?",
    a: (
      <p>
        The data can&apos;t say — and that&apos;s the honest answer. This set contains a $3,500
        package report describing a failed result <em>and</em> an $11,000 US report describing
        regret. Price buys you a market tier, not an outcome; the outcome depends on planning and
        on who actually performs the surgery.
      </p>
    ),
    aText:
      "The data can't say: it contains both a 3,500-euro failed result and an 11,000-dollar regret report. Price buys a market tier, not an outcome.",
  },
  {
    q: "Why patient reports instead of clinic price lists?",
    a: (
      <p>
        Because price lists are marketing and patient reports are receipts from memory. Both have
        biases — patients round numbers, forget add-ons, and the people who post are not a random
        sample — but patient reports have no incentive to look cheap. Read both; trust the
        overlap.
      </p>
    ),
    aText:
      "Price lists are marketing; patient reports are recollections with no incentive to look cheap. Both are biased - trust the overlap.",
  },
];

export default function CostStudyPage() {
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
          · {guide.readMinutes} min read · original data
        </p>
        <h1 className="mt-2 font-display text-4xl text-zinc-950 sm:text-5xl">
          What people actually paid for hair transplants
        </h1>
        <Byline publishedAt={guide.publishedAt} updatedAt={guide.updatedAt} siteName={BRAND.name} />

        <TLDR>
          <p>
            Across <strong>{ENTRIES.length} patient-stated prices</strong> we collected from
            public Reddit and forum posts: Turkey&apos;s package clinics cluster at{" "}
            <strong>€2,900–4,600 actually paid</strong> (median ~€{medEur.toLocaleString("en-US")}
            ; UK patients report a median of ~£{medGbp.toLocaleString("en-US")}) — not the €1,990
            of the ads. Turkey&apos;s premium, doctor-led tier runs{" "}
            <strong>€8,000–12,500</strong>. US reports sit at{" "}
            <strong>$10,000–13,000</strong>, and Canadian reports (all one famous practice) at{" "}
            <strong>$16,000–30,000</strong>. Every number links to the post it came from.
          </p>
        </TLDR>

        <Section title="Where these numbers come from">
          <p>
            Our research pipeline collects public discussion about hair-transplant clinics —
            Reddit, the major hair-loss forums, YouTube, news — and extracts structured facts
            from patient-posted threads under a strict rule: only figures the author explicitly
            states, no currency conversion, no computing totals from per-graft rates. From{" "}
            {ENTRIES.length + 6} extracted prices we removed duplicates (the same story posted in
            two or three subreddits) and three rows whose provider or figure couldn&apos;t be
            attributed from the text, leaving the {ENTRIES.length} below. The full dataset, with
            every source link, is published as{" "}
            <a
              href="https://github.com/aeulusan/hairpath/blob/main/src/config/cost-study.json"
              target="_blank"
              rel="noopener"
              className="underline underline-offset-2"
            >
              a versioned JSON file on GitHub
            </a>{" "}
            — this page renders directly from it.
          </p>
          <p>
            Honest limits: prices are self-reported and unverifiable; posters aren&apos;t a
            random sample (people with strong experiences post more); &quot;total&quot; means
            different things in different posts (some include hotels and flights, some
            don&apos;t — we show the all-inclusive flag where stated); and two reports concern a
            clinic our founder is affiliated with, marked{" "}
            <span className="text-violet-600">†</span> with the{" "}
            <Link href="/about" className="underline underline-offset-2">
              full disclosure here
            </Link>
            . They&apos;re included because excluding them would also be a choice.
          </p>
        </Section>

        <Section title="The headline finding: the ad price isn't the paid price">
          <p>
            Turkish package clinics advertise from €1,990. In {recentPackage.length} recent
            package-tier reports, nobody paid that: the range runs{" "}
            <strong>€2,900 to €4,600</strong> (and £3,200–3,600 / $3,000–4,800), driven up by
            graft counts, named-doctor and &quot;diamond&quot; tiers, and add-ons — one patient
            describes reaching €3,500 &quot;through massive pressure&quot; to buy extras. The
            paid prices still sit comfortably inside the published €2,000–5,000 band from our{" "}
            <Link href="/guides/hair-transplant-cost-turkey" className="underline underline-offset-2">
              cost guide
            </Link>{" "}
            — but at its middle and top, never its bottom.
          </p>
        </Section>

        <Section title="Turkey has two markets, not one">
          <p>
            The most useful split in this data isn&apos;t Turkey vs. abroad — it&apos;s inside
            Turkey. Package clinics cluster near €{medEur.toLocaleString("en-US")}; the premium,
            doctor-led tier (ASMED, HLC, Fuecapilar in these reports) charges{" "}
            <strong>€8,000–12,500</strong> — per graft, two to four times more, in the same
            country. Whatever that premium buys, the patients paying it consistently cite the
            same thing: the doctor&apos;s personal involvement. That question —{" "}
            <Link href="/clinics/who-performs-your-surgery" className="underline underline-offset-2">
              who actually performs your surgery
            </Link>{" "}
            — is exactly where the two tiers differ.
          </p>
        </Section>

        <Section title="The graft-count wrinkle">
          <p>
            Several package reports state 6,000+ grafts for ~£3,250 — an implied £0.54 per graft,
            roughly <strong>20× cheaper</strong> than North American per-graft rates in the same
            table. Read that both ways: packages are genuinely cheap, <em>and</em> graft counts
            are self-reported by clinics with every incentive to quote them high. A &quot;6,000
            graft&quot; session and a conservative 4,000-graft plan may move similar amounts of
            hair — our{" "}
            <Link href="/guides/how-many-grafts-do-i-need" className="underline underline-offset-2">
              graft-count guide
            </Link>{" "}
            covers why the number itself is part of the marketing.
          </p>
        </Section>

        <Section title="North America: paying more isn't new, and isn't a guarantee">
          <p>
            The US reports (all Bosley, the largest chain) sit at $10,000–13,000 — including
            threads from 2004 and 2011 at the same level, so two decades of medical inflation
            barely moved the sticker. The Canadian reports, all from one celebrated Vancouver
            practice, run $16,000–30,000. And the set includes honest counter-examples in both
            directions: an $11,000 US report describing regret, and a €3,500 package report
            describing a failed result. Price selects a tier; it doesn&apos;t purchase an
            outcome.
          </p>
        </Section>

        {MARKETS.map((m) => {
          const rows = marketRows(m.key);
          if (rows.length === 0) return null;
          return (
            <Section key={m.key} title={m.title}>
              {m.blurb && <p>{m.blurb}</p>}
              <DataTable
                caption={`Patient-reported prices — ${m.title}`}
                headers={["Clinic", "Year", "Grafts", "Price as stated", "Source"]}
                rows={rows}
              />
            </Section>
          );
        })}

        <Reveal>
          <p className="mt-4 text-xs leading-relaxed text-zinc-400">
            * Currency symbol written by the patient without naming a currency; we don&apos;t
            guess. † Founder-affiliated clinic —{" "}
            <Link href="/about" className="underline">
              disclosure
            </Link>
            . Prices are as stated; what each total includes varies by post.
          </p>
        </Reveal>

        <AssessmentCTA />

        <FAQ items={FAQ_ITEMS} />

        <Reveal>
          <section className="mt-10 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Sources
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Every row in the tables above links its original thread — those {ENTRIES.length}{" "}
              posts are the sources of this article. The curated dataset is published at{" "}
              <a
                href="https://github.com/aeulusan/hairpath/blob/main/src/config/cost-study.json"
                target="_blank"
                rel="noopener"
                className="underline underline-offset-2 hover:text-emerald-700"
              >
                github.com/aeulusan/hairpath — cost-study.json
              </a>
              . For published price ranges (clinic and industry figures), see our{" "}
              <Link href="/guides/hair-transplant-cost-turkey" className="underline underline-offset-2">
                Turkey cost guide
              </Link>
              .
            </p>
          </section>
        </Reveal>

        <RelatedGuides currentSlug={guide.slug} />

        <Reveal>
          <p className="mt-8 text-xs leading-relaxed text-zinc-400">
            This article is educational information, not medical or financial advice. Prices are
            individual patients&apos; public statements, not quotes, averages, or
            recommendations; clinics change prices at any time. Nothing here endorses any clinic
            — including the founder-affiliated one marked above. We do not recommend any
            medication — never start or stop one without consulting a doctor.
          </p>
        </Reveal>
      </main>
    </div>
  );
}
