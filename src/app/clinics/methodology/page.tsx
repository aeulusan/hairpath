import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import Link from "next/link";

export const metadata = {
  title: `Research Methodology — ${BRAND.name}`,
  description:
    "How our clinic research works: the public sources we collect, the rules AI summaries follow, human review before publishing, and how compensation stays separate.",
  alternates: { canonical: "https://www.hairpath.io/clinics/methodology" },
};

export default function MethodologyPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
        <Link href="/clinics" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">
          ← All clinics
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="font-display text-4xl text-zinc-950">How our clinic research works</h1>

        <div className="mt-6 space-y-6 text-[15px] leading-relaxed text-zinc-700">
          <Reveal><section>
            <h2 className="font-semibold text-zinc-900">What these pages are</h2>
            <p className="mt-1">
              Neutral summaries of publicly available discussion about hair transplant clinics —
              videos, news, and articles. Every claim is attributed and every source is linked. They
              are <strong>not</strong> reviews, rankings, endorsements, or medical advice.
            </p>
          </section></Reveal>
          <Reveal><section>
            <h2 className="font-semibold text-zinc-900">How summaries are made</h2>
            <p className="mt-1">
              A pipeline collects public sources on a recurring schedule and an AI model drafts a
              summary under strict rules: statements must be attributed to sources, quotes are
              verbatim and linked, and a critical theme must appear in at least two independent
              sources or it is dropped. A human reviews every profile before it is published. When
              there isn&apos;t enough material, the page says so instead of stretching thin data.
            </p>
          </section></Reveal>
          <Reveal><section>
            <h2 className="font-semibold text-zinc-900">How patient cases are matched to clinics</h2>
            <p className="mt-1">
              A forum or Reddit thread is filed under a clinic only when its title or excerpt names
              that clinic, and it counts as a case only when the text shows the author had the
              procedure there — a clinic mentioned in passing, or a surgeon who shares a surname
              with another, doesn&apos;t count. Several threads by the same patient count as one
              case. These checks are automatic, not reviewed by a person, and err toward leaving a
              thread out; case counts are a measure of what patients posted, not of a
              clinic&apos;s volume or quality. Every case links its original post in the{" "}
              <a href="/cases" className="text-emerald-700 underline">documented-cases index</a>.
            </p>
          </section></Reveal>
          <Reveal><section>
            <h2 className="font-semibold text-zinc-900">Money and independence</h2>
            <p className="mt-1">
              Some clinics pay {BRAND.name} for patient introductions. Those pages carry a
              disclosure badge. Where {BRAND.name}&apos;s founder has an ownership interest in a
              clinic, its page says so. Compensation and affiliation never change
              what a summary says — that policy has no exceptions, and if you ever catch us breaking
              it, we want to hear about it.
            </p>
          </section></Reveal>
          <Reveal><section>
            <h2 className="font-semibold text-zinc-900">Corrections and right of reply</h2>
            <p className="mt-1">
              Clinics can respond to their page at{" "}
              <a href={`mailto:${BRAND.supportEmail}`} className="text-emerald-700 underline">
                {BRAND.supportEmail}
              </a>
              ; responses are published verbatim. Correction requests are re-verified against
              sources and resolved within 7 days.
            </p>
          </section></Reveal>
        </div>
      </main>
    </div>
  );
}
