import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { listCaseStories, type DirectoryCase } from "@/lib/case-facts";
import { distinctOtherThreads, type Story } from "@/lib/case-stories";
import { breadcrumbLd } from "@/lib/structured-data";
import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";

const TITLE = "Documented Hair Transplant Cases: Patient-Posted Results, Indexed";
const DESCRIPTION =
  "A browsable index of real patient-posted hair transplant threads — graft counts, techniques, follow-up length, and prices where stated. Every case links its original post.";

export const metadata: Metadata = {
  title: `${TITLE} — ${BRAND.name}`,
  description: DESCRIPTION,
  alternates: { canonical: "https://www.hairpath.io/cases" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://www.hairpath.io/cases",
    siteName: BRAND.name,
    type: "website",
    images: [
      {
        url: "https://www.hairpath.io/opengraph-image",
        width: 1200,
        height: 630,
        alt: "HairPath — free AI hair loss assessment and neutral clinic research",
      },
    ],
  },
};

// The documented-cases directory: the index we wish existed when researching.
// It sends readers OUT to the communities that documented the cases — every
// row's primary link is the original thread, not a page of ours.

const SYMBOL: Record<string, string> = { EUR: "€", GBP: "£", USD: "$", INR: "₹", MXN: "MX$", TRY: "₺" };

function caseMeta(c: DirectoryCase): string {
  const bits: string[] = [];
  if (c.grafts) bits.push(`${c.grafts.toLocaleString("en-US")} grafts`);
  if (c.technique) bits.push(c.technique.toUpperCase());
  if (c.norwood) bits.push(`NW${c.norwood}`);
  if (c.followup_months) bits.push(`${c.followup_months} mo follow-up`);
  if (c.price_amount) {
    const sym = c.price_currency ? (SYMBOL[c.price_currency] ?? `${c.price_currency} `) : "$";
    bits.push(`${sym}${c.price_amount.toLocaleString("en-US")} stated`);
  }
  return bits.join(" · ");
}

function year(published: string | null): string {
  if (!published) return "";
  const y = new Date(published).getFullYear();
  return Number.isFinite(y) ? String(y) : "";
}

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ clinic?: string; detail?: string }>;
}) {
  const filters = await searchParams;
  // One entry per patient story; a story can span several threads.
  const all = await listCaseStories();
  const threadCount = all.reduce((n, c) => n + 1 + distinctOtherThreads(c).length, 0);

  // "Detailed" = the thread states at least one hard fact beyond existing.
  const detailed = (c: DirectoryCase) =>
    c.grafts != null || c.followup_months != null || c.price_amount != null;

  const shown = all.filter(
    (c) =>
      (!filters.clinic || c.clinic_slug === filters.clinic) &&
      (filters.detail !== "1" || detailed(c)),
  );

  // Group by clinic, alphabetically. Not by case count: a case count measures
  // how much a clinic's patients post, and a count-ranked directory would hand
  // the top slot to whoever is discussed most (our founder-affiliated clinic
  // included) rather than to anything a reader should weigh.
  const groups = new Map<string, Story<DirectoryCase>[]>();
  for (const c of shown) {
    const g = groups.get(c.clinic_slug) ?? [];
    g.push(c);
    groups.set(c.clinic_slug, g);
  }
  const grouped = [...groups.values()].sort((a, b) =>
    a[0].clinic_name.localeCompare(b[0].clinic_name),
  );

  const stats = {
    total: all.length,
    withGrafts: all.filter((c) => c.grafts != null).length,
    withFollowup: all.filter((c) => c.followup_months != null).length,
    withPrice: all.filter((c) => c.price_amount != null).length,
    clinics: new Set(all.map((c) => c.clinic_id)).size,
  };

  const clinicChips = [
    ...new Map(all.map((c) => [c.clinic_slug, { slug: c.clinic_slug, name: c.clinic_name }])).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));

  const datasetLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Documented hair transplant cases (patient-posted threads)",
    description: DESCRIPTION,
    url: "https://www.hairpath.io/cases",
    creator: { "@type": "Organization", name: BRAND.name, url: "https://www.hairpath.io" },
    isAccessibleForFree: true,
  };

  const chipHref = (key: "clinic" | "detail", value: string) => {
    const next = new URLSearchParams();
    for (const k of ["clinic", "detail"] as const) {
      const v = k === key ? (filters[k] === value ? undefined : value) : filters[k];
      if (v) next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `/cases?${qs}` : "/cases";
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbLd([
              { name: "HairPath", url: "https://www.hairpath.io" },
              { name: "Documented cases", url: "https://www.hairpath.io/cases" },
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

      <main className="mx-auto max-w-5xl px-6 py-8">
        <Reveal>
          <h1 className="font-display text-5xl text-zinc-950">Documented cases</h1>
          <p className="mt-2 max-w-2xl text-zinc-600">
            {stats.total} patient-documented hair transplant cases, drawn from {threadCount}{" "}
            threads on Reddit and the major hair-loss forums, indexed by clinic, graft count,
            follow-up length, and stated price. Every case links the patient&apos;s original
            post — the documentation belongs to the communities that wrote it; this page is
            the index.
          </p>
        </Reveal>

        <Reveal>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="documented cases" value={stats.total} />
            <Stat label="with graft counts" value={stats.withGrafts} />
            <Stat label="with follow-up" value={stats.withFollowup} />
            <Stat label="with stated price" value={stats.withPrice} />
            <Stat label="clinics covered" value={stats.clinics} />
          </div>
        </Reveal>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
            Filter
          </span>
          <Link
            href={chipHref("detail", "1")}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              filters.detail === "1"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
          >
            with hard numbers
          </Link>
          {clinicChips.map((c) => (
            <Link
              key={c.slug}
              href={chipHref("clinic", c.slug)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                filters.clinic === c.slug
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              {c.name}
            </Link>
          ))}
          {(filters.clinic || filters.detail) && (
            <Link href="/cases" className="text-xs text-zinc-500 underline">
              clear
            </Link>
          )}
        </div>

        {grouped.map((cases) => {
          const first = cases[0];
          const affiliated = !!first.founder_affiliated;
          return (
            <section key={first.clinic_slug} className="mt-10">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-display text-2xl text-zinc-900">
                  <Link
                    href={`/clinics/${first.clinic_slug}`}
                    className="hover:text-emerald-700"
                  >
                    {first.clinic_name}
                  </Link>
                </h2>
                {first.clinic_country && (
                  <span className="text-sm text-zinc-500">{first.clinic_country}</span>
                )}
                <span className="text-sm text-zinc-400">
                  · {cases.length} case{cases.length === 1 ? "" : "s"}
                </span>
                {affiliated && (
                  <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
                    founder-affiliated —{" "}
                    <Link href="/about" className="underline">
                      disclosure
                    </Link>
                  </span>
                )}
              </div>
              <ul className="mt-3 divide-y divide-zinc-100 rounded-3xl border border-zinc-200 bg-white">
                {cases.map((c) => {
                  const meta = caseMeta(c);
                  const others = distinctOtherThreads(c);
                  return (
                    <li key={c.source_id}>
                      <a
                        href={c.url}
                        target="_blank"
                        rel="nofollow noopener"
                        className="group block px-5 py-3 transition hover:bg-zinc-50"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800 group-hover:text-emerald-700">
                            {c.title}
                          </span>
                          <span className="shrink-0 text-xs text-zinc-400">
                            {c.kind}
                            {year(c.published_at) && ` · ${year(c.published_at)}`} ↗
                          </span>
                        </div>
                        {meta && <p className="mt-0.5 text-xs text-zinc-500">{meta}</p>}
                      </a>
                      {others.length > 0 && (
                        <p className="-mt-1 px-5 pb-3 text-xs text-zinc-400">
                          More from this patient:{" "}
                          {others.map((t, i) => (
                            <span key={t.source_id}>
                              {i > 0 && " · "}
                              <a
                                href={t.url}
                                target="_blank"
                                rel="nofollow noopener"
                                className="underline hover:text-emerald-700"
                              >
                                {t.kind}
                                {year(t.published_at) && ` ${year(t.published_at)}`}
                                {t.followup_months ? `, ${t.followup_months} mo` : ""}
                              </a>
                            </span>
                          ))}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {grouped.length === 0 && (
          <p className="mt-10 text-sm text-zinc-500">
            No cases match these filters.{" "}
            <Link href="/cases" className="text-emerald-700 underline">
              Clear filters
            </Link>
          </p>
        )}

        <Reveal>
          <section className="mt-12 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              What this index is and isn&apos;t
            </h2>
            <div className="mt-2 space-y-2 text-sm text-zinc-600">
              <p>
                Facts shown (grafts, technique, follow-up, price) are only what each thread&apos;s
                author explicitly stated — extracted by our pipeline under a no-guessing rule and
                shown with the original post so you can verify in one click. A thread is listed
                under a clinic only when its title or excerpt names that clinic and our pipeline
                reads it as the place the procedure was done. Threads that look like the same
                patient (one thread under two links, a crosspost, or the same exact graft count
                at the same clinic) are shown as one case. Both steps are automatic and can
                still be wrong; the linked post is always the authority. Found a mismatch?{" "}
                <Link href="/about" className="underline">
                  Tell us
                </Link>
                .
              </p>
              <p>
                This is not an outcomes database: people who post are not a random sample, happy
                and unhappy patients post at different rates, and a case count is a measure of
                documentation, not quality. For how we collect and summarize sources, see the{" "}
                <Link href="/clinics/methodology" className="underline">
                  methodology
                </Link>
                . For what the prices mean in aggregate, see{" "}
                <Link
                  href="/guides/what-people-actually-pay-for-a-hair-transplant"
                  className="underline"
                >
                  what people actually paid
                </Link>
                .
              </p>
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section className="mt-8 rounded-3xl bg-emerald-900 px-6 py-8 text-center">
            <h2 className="font-display text-2xl text-white">
              Want to know which cases look like yours?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-emerald-100/80">
              The free assessment estimates your Norwood stage and graft range from photos, then
              shows documented cases with similar numbers — including &quot;medication
              first&quot; when that&apos;s the honest answer.
            </p>
            <Link
              href="/assessment"
              className="mt-4 inline-block rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
            >
              Get your free assessment
            </Link>
          </section>
        </Reveal>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3">
      <div className="font-display text-3xl text-zinc-900">{value}</div>
      <div className="mt-0.5 text-xs text-zinc-500">{label}</div>
    </div>
  );
}
