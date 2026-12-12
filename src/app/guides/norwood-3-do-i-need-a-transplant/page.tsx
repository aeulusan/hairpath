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

const guide = getGuide("norwood-3-do-i-need-a-transplant")!;

export const metadata = guideMetadata(
  "norwood-3-do-i-need-a-transplant",
  "Norwood 3: Do You Need a Hair Transplant Yet?",
);

// The article behind the assessment's most common honest outcome:
// "medication first". Reports what published studies say without recommending
// any medication — prescribing decisions stay with doctors, and the copy says
// so explicitly. This page is the long-form version of the product's honesty.

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "Is Norwood 3 considered bad?",
    a: (
      <p>
        It&apos;s the first stage classified as true male-pattern baldness — deep temple
        recession, usually with an intact forelock and crown. It&apos;s also extremely common
        and, importantly, it&apos;s the stage where you still have the most options: the loss
        is limited, the donor area is untouched, and stabilization can preserve most of what
        you see in the mirror.
      </p>
    ),
    aText:
      "Norwood 3 is the first stage classified as true male-pattern baldness - deep temple recession. It is very common and the stage with the most options still open.",
  },
  {
    q: "Can Norwood 3 be reversed without surgery?",
    a: (
      <p>
        Partially, sometimes. In published trials, oral finasteride produced increased hair
        density in about 80% of men over 12 months, and a 2024 trial of a topical
        finasteride-minoxidil combination reported response in 86.7% of participants. Regrowth
        is usually modest and strongest at the crown; fully reversing a receded hairline with
        medication alone is uncommon. Whether any of this applies to you is a prescribing
        decision for a doctor — we don&apos;t recommend medication.
      </p>
    ),
    aText:
      "Sometimes partially: trials report increased density in about 80% of men on oral finasteride over 12 months, but full hairline reversal from medication alone is uncommon. A doctor must decide if medication fits you.",
  },
  {
    q: "How many grafts does a Norwood 3 transplant take?",
    a: (
      <p>
        Published tables put it around 1,000–1,600 grafts — a comparatively small procedure.
        Our guide to graft counts covers why your exact number depends on hair caliber,
        contrast, and donor density rather than the stage alone.
      </p>
    ),
    aText:
      "Published tables put Norwood 3 at about 1,000-1,600 grafts, with the exact number depending on hair caliber, contrast, and donor density.",
  },
  {
    q: "What happens if I get a transplant at Norwood 3 and keep losing hair?",
    a: (
      <p>
        The transplanted hair stays while the native hair behind it goes — producing the
        isolated-hairline look that drives many revision surgeries. Each repair spends more of
        a donor supply that doesn&apos;t regrow. This is the single strongest argument for
        stabilizing loss before transplanting at an early stage, and it&apos;s why responsible
        surgeons ask what your loss has done in the last 12 months before quoting anything.
      </p>
    ),
    aText:
      "Transplanted hair stays while native hair behind it continues to recede, creating an isolated hairline that needs donor-consuming repairs - the main reason to stabilize loss before early surgery.",
  },
  {
    q: "At what age is a transplant at Norwood 3 riskiest?",
    a: (
      <p>
        The younger you are, the more future loss a plan must survive. A 23-year-old at
        Norwood 3 with aggressive progression may be headed for Norwood 6, where the whole
        donor supply is needed; spending 1,500 grafts on today&apos;s hairline can make the
        eventual pattern untreatable. The same stage at 45 with years of stability is a much
        safer surgical bet.
      </p>
    ),
    aText:
      "The younger and more actively progressing you are, the riskier early surgery is: grafts spent on today's hairline may be needed for the eventual pattern.",
  },
  {
    q: "When does surgery at Norwood 3 actually make sense?",
    a: (
      <p>
        Broadly: when the loss has been stable for a year or more (with or without
        medication), the donor area comfortably covers the plan with reserves for the future,
        and the goal is framed as restoring the frame of the face rather than chasing a
        teenage hairline. Under those conditions Norwood 3 results are among the most
        natural-looking in hair restoration.
      </p>
    ),
    aText:
      "When loss has been stable for a year or more, the donor area covers the plan with reserves, and the goal is a mature, natural hairline - then Norwood 3 results are among the best.",
  },
];

const SOURCES = [
  {
    label: "Arca et al. — oral finasteride vs topical minoxidil, 12-month trial (PubMed 15316165)",
    url: "https://pubmed.ncbi.nlm.nih.gov/15316165/",
  },
  {
    label: "2024 randomized trial — topical finasteride 0.25% + minoxidil 5% vs minoxidil (JDD)",
    url: "https://jddonline.com/articles/dermatology/S1545961624P7826X",
  },
  {
    label: "Finasteride phase III long-term data review (PubMed 12894990)",
    url: "https://pubmed.ncbi.nlm.nih.gov/12894990/",
  },
  {
    label: "Five-year finasteride cohort, 801 men (PubMed 25903108)",
    url: "https://pubmed.ncbi.nlm.nih.gov/25903108/",
  },
  {
    label: "Bernstein Medical — graft numbers by Norwood class",
    url: "https://www.bernsteinmedical.com/hair-transplant/basics/graft-numbers/",
  },
];

export default function Norwood3GuidePage() {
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
          Norwood 3: do you actually need a transplant yet?
        </h1>
        <Byline
          publishedAt={guide.publishedAt}
          updatedAt={guide.updatedAt}
          siteName={BRAND.name}
        />

        <TLDR>
          <p>
            Often <strong>not yet</strong>. Norwood 3 is the earliest stage surgeons treat, and
            it&apos;s also the stage where surgery on actively progressing loss ages worst:
            transplanted hair stays while native hair keeps receding behind it. Published
            trials report that medication stabilizes or improves hair in roughly{" "}
            <strong>80–90% of men</strong>, which is why &quot;stabilize first, operate second
            — if at all&quot; is the consensus sequence. Surgery at Norwood 3 makes sense once
            loss has been stable for 12+ months and the donor budget covers the future, not
            just today.
          </p>
        </TLDR>

        <Section title="What Norwood 3 actually is">
          <p>
            Norwood 3 is deep, clearly visible recession at both temples — the first stage the
            scale classifies as true male-pattern baldness rather than a maturing hairline. The
            crown is usually intact (Norwood 3 vertex adds crown thinning). It typically takes{" "}
            <Link href="/guides/how-many-grafts-do-i-need" className="underline underline-offset-2">
              1,000–1,600 grafts
            </Link>{" "}
            to restore surgically — a small procedure by modern standards, which is exactly why
            clinics quote it so readily.
          </p>
        </Section>

        <Section title="The problem with operating on a moving target">
          <p>
            A transplant relocates hair; it does nothing to stop the loss process in the hair
            around it. At Norwood 3 most of your visible hair is native hair that pattern loss
            is still working on. Operate while that process is active and the sequence is
            predictable: the new hairline holds, the hair behind it thins, and a few years
            later you&apos;re a repair case — buying grafts from a{" "}
            <Link href="/guides/how-many-grafts-do-i-need" className="underline underline-offset-2">
              donor supply that never regrows
            </Link>{" "}
            to chase a retreating border.
          </p>
          <p>
            This is why the question a responsible clinic asks first isn&apos;t &quot;how do
            you want your hairline?&quot; but &quot;what has your loss done in the last
            year?&quot;
          </p>
        </Section>

        <Section title="What the medication studies actually report">
          <p>
            {BRAND.name} does not recommend medication — prescribing is a doctor&apos;s
            decision, made in person, with your history. What we can do is report the published
            numbers that explain why doctors so often say &quot;stabilize first&quot;:
          </p>
          <DataTable
            caption="Published results for hair-loss stabilization treatments in men"
            headers={["Finding", "Study", "Result"]}
            rows={[
              [
                "Oral finasteride, 12 months",
                "65-man randomized trial",
                "Increased hair density in 80% (vs 52% for topical minoxidil 5%)",
              ],
              [
                "Topical finasteride + minoxidil",
                "2024 trial, 164 men",
                "86.7% response vs 69.1% for minoxidil alone",
              ],
              [
                "Finasteride, 5 years",
                "Pooled phase III data, 1,553 men",
                "93% lower likelihood of further visible loss vs placebo",
              ],
              [
                "No treatment",
                "Placebo arms, long-term studies",
                "Significant, progressive loss continued",
              ],
            ]}
          />
          <p>
            Read the fine print the way we do: these are mostly small trials, &quot;response&quot;
            means stabilization or modest regrowth rather than a restored hairline, the 93%
            figure is relative to placebo, and finasteride has documented side effects a doctor
            must walk you through. The honest summary isn&apos;t &quot;pills fix it&quot; —
            it&apos;s that for most men, stabilization works well enough to change what surgery
            is for: from chasing loss to finishing the job on a stable head.
          </p>
        </Section>

        <Section title="When surgery at Norwood 3 is the right call">
          <p>Three conditions, ideally all at once:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Stability.</strong> Twelve months or more without visible progression —
              with medication, or without it if you&apos;re older and your pattern has settled.
            </li>
            <li>
              <strong>Donor headroom.</strong> The plan spends a minority of your lifetime
              supply, leaving reserves for the pattern you might still become.
            </li>
            <li>
              <strong>A mature target.</strong> Restoring the frame of your face, not your
              17-year-old hairline. Agreeing to a conservative design is the best predictor of
              still liking it at 50.
            </li>
          </ul>
          <p>
            Meet all three and Norwood 3 is one of the most satisfying procedures in hair
            restoration: small case, dense donor, natural result.
          </p>
        </Section>

        <AssessmentCTA />

        <FAQ items={FAQ_ITEMS} />

        <Sources items={SOURCES} />

        <RelatedGuides currentSlug={guide.slug} />

        <Reveal>
          <p className="mt-8 text-xs leading-relaxed text-zinc-400">
            This guide is educational information, not medical advice, a diagnosis, or a
            treatment recommendation. {BRAND.name} does not recommend any medication or
            procedure; finasteride and minoxidil are prescription-governed treatments with
            documented side effects, and the decision to use, start, or stop them belongs with
            you and a licensed physician. Study figures are population-level results from the
            cited trials and may not reflect your outcome.
          </p>
        </Reveal>
      </main>
    </div>
  );
}
