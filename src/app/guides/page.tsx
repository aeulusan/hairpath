import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { GUIDES } from "@/config/guides";
import Link from "next/link";

export const metadata = {
  title: `Hair Transplant Guides — ${BRAND.name}`,
  description:
    "Plain-language, source-cited answers to the questions people actually ask about hair transplants — graft counts, candidacy, costs, and what clinics won't tell you.",
  alternates: { canonical: "https://www.hairpath.io/guides" },
};

export default function GuidesIndexPage() {
  return (
    <div className="min-h-screen">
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
        <h1 className="font-display text-5xl text-zinc-950">Guides</h1>
        <p className="mt-3 text-zinc-600">
          Honest, source-cited answers to the questions people actually ask — written to inform a
          decision, including the decision not to have surgery. Every figure is attributed; where
          sources disagree, we show the range.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Reveal>
            <Link
              href="/tools/whats-my-norwood"
              className="block h-full rounded-3xl border border-emerald-300 bg-emerald-50 p-6 transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-emerald-900/10"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Free tool
              </p>
              <h2 className="mt-1.5 font-display text-2xl text-zinc-950">
                What&apos;s my Norwood?
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">
                Pick the pattern closest to yours — get an honest read per stage, including
                &quot;do nothing yet.&quot;
              </p>
            </Link>
          </Reveal>
          <Reveal>
            <Link
              href="/tools/graft-calculator"
              className="block h-full rounded-3xl border border-emerald-300 bg-emerald-50 p-6 transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-emerald-900/10"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Free tool
              </p>
              <h2 className="mt-1.5 font-display text-2xl text-zinc-950">
                Hair graft calculator
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">
                Your stage and hair thickness — a sourced graft range, hair count, donor-budget
                share, and cost by country.
              </p>
            </Link>
          </Reveal>
        </div>

        <div className="mt-4 space-y-4">
          {GUIDES.map((g) => (
            <Reveal key={g.slug}>
              <Link
                href={`/guides/${g.slug}`}
                className="block rounded-3xl border border-zinc-200 p-6 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md hover:shadow-emerald-900/5"
              >
                <p className="text-xs text-zinc-400">
                  Updated {new Date(`${g.updatedAt}T00:00:00Z`).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}{" "}
                  · {g.readMinutes} min read
                </p>
                <h2 className="mt-1.5 font-display text-2xl text-zinc-950">{g.title}</h2>
                <p className="mt-1.5 text-sm text-zinc-600">{g.description}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </main>
    </div>
  );
}
