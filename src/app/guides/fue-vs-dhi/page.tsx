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

const guide = getGuide("fue-vs-dhi")!;

export const metadata = guideMetadata(
  "fue-vs-dhi",
  "FUE vs DHI: What's Actually Different?",
);

// Comparison query where marketing noise is loudest. The honest finding from
// research: no rigorous head-to-head evidence exists, so the article says so
// plainly instead of manufacturing a winner.

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "Is DHI better than FUE?",
    a: (
      <p>
        There is no rigorous evidence that it is. No large, well-designed randomized trial
        shows implanter-pen placement outgrowing skilled forceps placement. Both are the same
        extraction method with different placement tools, and the differences between surgeons
        are larger than the differences between the techniques.
      </p>
    ),
    aText:
      "No rigorous evidence says so. No large randomized trial shows implanter-pen placement beats skilled forceps placement; surgeon skill matters more than the technique.",
  },
  {
    q: "Is DHI more expensive than FUE?",
    a: (
      <p>
        Usually, yes — clinics typically price DHI above their own FUE packages, citing the
        implanter pens (often single-use) and the extra handling time per graft. Whether that
        premium buys a visibly different result is exactly what the evidence doesn&apos;t
        establish.
      </p>
    ),
    aText:
      "Usually yes - clinics price DHI above their own FUE, citing implanter pens and longer per-graft handling - but evidence of a visibly better result is lacking.",
  },
  {
    q: "Does DHI avoid shaving your head?",
    a: (
      <p>
        Often partially. Because the pen places grafts without pre-made channels, many clinics
        offer DHI with only the donor area shaved, leaving existing recipient-area hair long —
        a real logistical advantage for people hiding the procedure, and one of DHI&apos;s few
        concrete, uncontested selling points.
      </p>
    ),
    aText:
      "Often partially: many clinics offer DHI with only the donor area shaved, which is one of its few concrete, uncontested advantages.",
  },
  {
    q: "Is DHI better for density?",
    a: (
      <p>
        Both camps claim the density advantage — DHI marketing says the pen packs tighter;
        forceps advocates say separate channel-making lets them pack tighter. That both sides
        claim the same win tells you the honest answer: published evidence doesn&apos;t settle
        it, and the operator&apos;s skill dominates either tool.
      </p>
    ),
    aText:
      "Both camps claim the density advantage, and published evidence settles nothing - the operator's skill dominates either tool.",
  },
  {
    q: "Which technique has a faster recovery?",
    a: (
      <p>
        Very similar. Both are FUE at the donor site, so donor healing is identical. DHI
        proponents cite less recipient-area trauma from skipping pre-made channels; in
        practice both approaches have people presentable within one to two weeks, with final
        growth judged at 12 months either way.
      </p>
    ),
    aText:
      "Very similar: donor healing is identical since both are FUE at the donor site, and both have patients presentable within one to two weeks.",
  },
  {
    q: "So how should I actually choose?",
    a: (
      <p>
        Choose the team, not the acronym. Ask who performs each phase, how many procedures run
        in parallel, and to see documented cases with your hair type and stage. A skilled team
        will give you a good result with either tool; an assembly line will disappoint you
        with both.
      </p>
    ),
    aText:
      "Choose the team, not the acronym: ask who performs each phase and review documented cases. A skilled team succeeds with either tool.",
  },
];

const SOURCES = [
  {
    label: "RealSelf — DHI hair transplant overview (notes the lack of comparative studies)",
    url: "https://www.realself.com/surgical/dhi-hair-transplant",
  },
  {
    label: "Hims — DHI hair transplant explainer",
    url: "https://www.hims.com/blog/dhi-hair-transplant",
  },
  {
    label: "Acibadem International — what the implanter pen changes, and what it does not",
    url: "https://acibademinternational.com/blog/fue-vs-dhi-what-the-implanter-pen-changes-and-what-it-does-not/",
  },
  {
    label: "Dr. Serkan Aygin Clinic — DHI vs FUE comparison (clinic perspective)",
    url: "https://www.drserkanaygin.com/blog/dhi-vs-fue/",
  },
];

export default function FueDhiGuidePage() {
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
          FUE vs DHI: what&apos;s actually different?
        </h1>
        <Byline
          publishedAt={guide.publishedAt}
          updatedAt={guide.updatedAt}
          siteName={BRAND.name}
        />

        <TLDR>
          <p>
            <strong>DHI is FUE.</strong> The extraction — removing follicular units one by one
            — is identical; the only difference is placement. Classic FUE opens recipient
            channels first, then places grafts with forceps; DHI loads each graft into a
            spring-loaded implanter pen that opens the channel and places the graft in one
            motion. No large, well-designed trial shows either method growing more hair, so
            the acronym on the brochure matters far less than who is holding the tool.
          </p>
        </TLDR>

        <Section title="The one real difference: how grafts are placed">
          <DataTable
            caption="FUE vs DHI compared step by step"
            headers={["Step", "Classic FUE", "DHI"]}
            rows={[
              ["Extraction", "Micro-punch, graft by graft", "Identical — DHI is an FUE variant"],
              [
                "Recipient site",
                "Channels opened first (blade/sapphire), grafts placed after with forceps",
                "Implanter pen opens channel and places graft in one motion",
              ],
              ["Shaving", "Full shave typical", "Often donor-only shave possible"],
              ["Session speed", "Faster for large cases", "Slower per graft; large cases take longer or split"],
              ["Typical price", "Clinic's base price", "Usually priced at a premium"],
            ]}
          />
          <p>
            Everything else you&apos;ll read — &quot;more natural,&quot; &quot;denser,&quot;
            &quot;better survival&quot; — is a claim about what that placement difference{" "}
            <em>might</em> do, and the claims point in both directions depending on who&apos;s
            selling what.
          </p>
        </Section>

        <Section title="What the evidence actually shows">
          <p>
            Strikingly little. Patient-education sources note there are no published studies
            directly comparing results between the two methods, and no large randomized trial
            shows implanter-pen placement outgrowing skilled forceps placement. The
            theoretical case for DHI — less graft handling between extraction and placement,
            so less time for grafts to degrade — is plausible but unproven at the level that
            should drive a four-figure pricing premium.
          </p>
          <p>
            Meanwhile the factor with the strongest evidence behind it is boring: graft
            survival depends on handling quality and team skill, with published survival
            spanning roughly{" "}
            <Link href="/guides/how-many-grafts-do-i-need" className="underline underline-offset-2">
              85–95% in well-performed procedures
            </Link>{" "}
            of either kind. The spread between a careful team and a careless one is far wider
            than any claimed spread between FUE and DHI.
          </p>
        </Section>

        <Section title="DHI's real, uncontested advantages">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>No-shave or donor-only-shave options</strong>, because no recipient
              channels are pre-opened — genuinely valuable if you need the procedure to be
              discreet.
            </li>
            <li>
              <strong>Suits smaller, precision cases</strong> — hairline refinements and
              smaller counts where the slower per-graft pace costs little.
            </li>
          </ul>
          <p>
            And the honest flip side: for large sessions the pen&apos;s slower pace means
            longer surgery or more hands involved — worth asking a DHI clinic exactly who
            will be loading and placing for six hours.
          </p>
        </Section>

        <Section title="How to use this when comparing clinics">
          <p>
            Treat the technique line on a quote as a price tag, not a quality signal. The
            questions that actually separate clinics are the same for both acronyms: who
            performs each phase of the surgery, how many patients run in parallel, and what
            documented, dated patient cases look like at 12 months for your stage and hair
            type. Our{" "}
            <Link href="/clinics" className="underline underline-offset-2">
              clinic research pages
            </Link>{" "}
            and the{" "}
            <Link href="/clinics/who-performs-your-surgery" className="underline underline-offset-2">
              who-performs-your-surgery explainer
            </Link>{" "}
            are built for exactly those questions.
          </p>
        </Section>

        <AssessmentCTA />

        <FAQ items={FAQ_ITEMS} />

        <Sources items={SOURCES} />

        <RelatedGuides currentSlug={guide.slug} />

        <Reveal>
          <p className="mt-8 text-xs leading-relaxed text-zinc-400">
            This guide is educational information, not medical advice or a treatment
            recommendation. Technique suitability is individual — hair characteristics, loss
            pattern, and case size all matter — and must be assessed in person by a licensed
            physician. {BRAND.name} has no commercial relationship with any source cited
            above.
          </p>
        </Reveal>
      </main>
    </div>
  );
}
