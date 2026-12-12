import Reveal from "@/components/ui/Reveal";
import { GUIDES, REVIEWER } from "@/config/guides";
import Link from "next/link";

// Shared building blocks for /guides articles, in the site's component
// dialect (zinc/emerald, rounded-3xl, Reveal). Server-safe: no client hooks.

/** Byline + medical-review line, with the affiliation disclosed inline. */
export function Byline({
  publishedAt,
  updatedAt,
  siteName,
}: {
  publishedAt: string;
  updatedAt: string;
  siteName: string;
}) {
  return (
    <div className="mt-3 space-y-1 text-sm text-zinc-500">
      <p>
        By {siteName} Research · AI-assisted, human-edited · Published{" "}
        {formatGuideDate(publishedAt)} · Updated {formatGuideDate(updatedAt)}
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
  );
}

export function formatGuideDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function TLDR({ children }: { children: React.ReactNode }) {
  return (
    <Reveal>
      <div className="mt-8 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
          The short answer
        </p>
        <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-zinc-800">{children}</div>
      </div>
    </Reveal>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal>
      <section className="mt-10">
        <h2 className="font-display text-2xl text-zinc-950">{title}</h2>
        <div className="mt-3 space-y-4 text-[15px] leading-relaxed text-zinc-700">{children}</div>
      </section>
    </Reveal>
  );
}

export function DataTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: string[];
  rows: (string | React.ReactNode)[][];
}) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-zinc-200">
      <table className="w-full min-w-[20rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-3 font-semibold sm:px-4">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 text-zinc-700">
          {rows.map((cells, i) => (
            <tr key={i} className={i % 2 ? "bg-zinc-50/50" : undefined}>
              {cells.map((c, j) => (
                <td
                  key={j}
                  className={`px-3 py-3 sm:px-4 ${j === 0 ? "font-medium text-zinc-900" : ""}`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface FaqItem {
  q: string;
  a: React.ReactNode;
  /** Plain-text answer for the FAQPage JSON-LD. */
  aText: string;
}

export function FAQ({ items }: { items: FaqItem[] }) {
  return (
    <Reveal>
      <section className="mt-10">
        <h2 className="font-display text-2xl text-zinc-950">Common questions</h2>
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-zinc-200 p-5 open:border-emerald-300 open:bg-emerald-50/30"
            >
              <summary className="cursor-pointer list-none font-semibold text-zinc-900 marker:content-none">
                {item.q}
              </summary>
              <div className="mt-2 space-y-2 text-sm leading-relaxed text-zinc-700">{item.a}</div>
            </details>
          ))}
        </div>
      </section>
    </Reveal>
  );
}

export function faqJsonLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.aText },
    })),
  };
}

export function Sources({ items }: { items: { label: string; url: string }[] }) {
  return (
    <Reveal>
      <section className="mt-10 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Sources</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-zinc-600">
          {items.map((s) => (
            <li key={s.url}>
              <a
                href={s.url}
                target="_blank"
                rel="nofollow noopener"
                className="underline underline-offset-2 hover:text-emerald-700"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-zinc-400">
          Figures are reported as the cited sources state them; where sources disagree, we show the
          range rather than picking a side.
        </p>
      </section>
    </Reveal>
  );
}

/** Cross-links to the other guides + the calculator: internal links tell
 * crawlers which pages matter, and readers get a next step that isn't a CTA. */
export function RelatedGuides({ currentSlug }: { currentSlug: string }) {
  const others = GUIDES.filter((g) => g.slug !== currentSlug);
  return (
    <Reveal>
      <section className="mt-10">
        <h2 className="font-display text-2xl text-zinc-950">Keep reading</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {others.map((g) => (
            <Link
              key={g.slug}
              href={`/guides/${g.slug}`}
              className="rounded-2xl border border-zinc-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/30"
            >
              <p className="text-sm font-semibold text-zinc-900">{g.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">{g.question}</p>
            </Link>
          ))}
          <Link
            href="/tools/whats-my-norwood"
            className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 transition hover:-translate-y-0.5 hover:shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Free tool
            </p>
            <p className="mt-1 text-sm font-semibold text-zinc-900">What&apos;s my Norwood?</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Pick your pattern, get an honest read — including &quot;do nothing yet.&quot;
            </p>
          </Link>
          <Link
            href="/tools/graft-calculator"
            className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 transition hover:-translate-y-0.5 hover:shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Free tool
            </p>
            <p className="mt-1 text-sm font-semibold text-zinc-900">Hair graft calculator</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Your stage + hair thickness → graft range, donor budget, cost by country.
            </p>
          </Link>
        </div>
      </section>
    </Reveal>
  );
}

export function AssessmentCTA() {
  return (
    <Reveal>
      <section className="relative mt-10 overflow-hidden rounded-3xl bg-zinc-900 p-6 text-white">
        <div className="pointer-events-none absolute -top-16 right-0 h-48 w-48 rounded-full bg-emerald-500/20 blur-3xl" />
        <h2 className="relative font-semibold">Want a number for your own head?</h2>
        <p className="relative mt-1.5 text-sm text-zinc-300">
          Upload a few photos and get a free, educational estimate of your Norwood stage and graft
          range in about two minutes. It&apos;s the same estimate whether or not you ever get
          surgery — &quot;medication first&quot; and &quot;not a good candidate&quot; are answers we
          give often.
        </p>
        <Link
          href="/assessment"
          className="relative mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          Get your free estimate
        </Link>
      </section>
    </Reveal>
  );
}
