import {
  CaseLinkRows,
  CaseStatCards,
  MentionsChart,
  type StatItem,
  ThemeCards,
} from "@/components/clinic/ClinicPageSections";
import BorderBeam from "@/components/ui/BorderBeam";
import { BRAND } from "@/config/brand";
import { clinicCaseSummary, listClinicCases } from "@/lib/case-facts";
import { distinctOtherThreads } from "@/lib/case-stories";
import { CARE_MODEL_LABELS } from "@/lib/clinic-facts";
import { clinicBreadcrumbLd } from "@/lib/structured-data";
import {
  getClinicBySlug,
  getProfile,
  listSources,
  mentionsByMonth,
  seedClinics,
} from "@/lib/discover-db";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const clinic = await getClinicBySlug(slug);
  if (!clinic) return {};
  // The title only promises a summary when an approved one is on the page.
  const profile = await getProfile(clinic.id);
  const year = new Date().getFullYear();
  const published = profile?.review_status === "approved";
  return {
    title: published
      ? `${clinic.name} Hair Transplant — What People Actually Say (${year})`
      : `${clinic.name} Hair Transplant — Patient Cases & Public Sources (${year})`,
    description: published
      ? `Neutral summary of public discussion about ${clinic.name}: themes, quotes, and every source linked.`
      : `Patient-documented cases and public sources about ${clinic.name}, every one linked to its original post.`,
    alternates: { canonical: `https://www.hairpath.io/clinics/${slug}` },
  };
}

// "none" has no badge: a label like "Not yet evaluated" beside a clinic's name
// reads as a verdict on the clinic, when it only describes our own process.
const VERIFICATION_BADGE = {
  verified_partner: { label: "Verified partner", cls: "bg-emerald-100 text-emerald-800" },
  in_progress: { label: "Evaluation in progress", cls: "bg-amber-100 text-amber-800" },
  none: null,
} as const;

export default async function ClinicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview_token?: string }>;
}) {
  const { slug } = await params;
  const { preview_token } = await searchParams;
  await seedClinics();
  const clinic = await getClinicBySlug(slug);
  if (!clinic) notFound();

  const [profile, sources, months, caseSummary, caseLinks] = await Promise.all([
    getProfile(clinic.id),
    listSources(clinic.id),
    mentionsByMonth(clinic.id),
    clinicCaseSummary(clinic.id),
    listClinicCases(clinic.id),
  ]);
  const isAdminPreview =
    !!process.env.ADMIN_TOKEN && preview_token === process.env.ADMIN_TOKEN;
  const showProfile = profile && (profile.review_status === "approved" || isAdminPreview);
  const sourceById = new Map(sources.map((s) => [s.id, s]));
  const badge = VERIFICATION_BADGE[clinic.verification_status];

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(clinicBreadcrumbLd(clinic.name, clinic.slug)),
        }}
      />
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
        <Link href="/clinics" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">
          ← All clinics
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">
        {/* 1. Header */}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl text-zinc-950">{clinic.name}</h1>
          {badge && (
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>
              {badge.label}
            </span>
          )}
        </div>
        <p className="mt-1 text-zinc-500">
          {[clinic.city, clinic.country].filter(Boolean).join(", ")}
          {clinic.website && (
            <>
              {" · "}
              <a
                href={clinic.website}
                target="_blank"
                rel="nofollow noopener"
                className="text-emerald-700 underline"
              >
                {new URL(clinic.website).hostname.replace(/^www\./, "")}
              </a>
            </>
          )}
        </p>
        {(clinic.founded_year ||
          clinic.techniques.length > 0 ||
          clinic.languages.length > 0 ||
          clinic.care_model !== "unstated") && (
          <div className="mt-4 flex flex-wrap gap-2">
            {clinic.founded_year && <FactChip>Founded {clinic.founded_year}</FactChip>}
            {clinic.techniques.map((t) => (
              <FactChip key={t}>{t}</FactChip>
            ))}
            {clinic.care_model !== "unstated" && (
              <FactChip title={`As stated by the clinic${clinic.care_model_source ? ` — ${clinic.care_model_source}` : ""}`}>
                {CARE_MODEL_LABELS[clinic.care_model]}
                <span className="ml-1 text-zinc-400">*</span>
              </FactChip>
            )}
            {clinic.languages.length > 0 && (
              <FactChip>
                {clinic.languages.slice(0, 4).join(", ")}
                {clinic.languages.length > 4 ? ` +${clinic.languages.length - 4}` : ""}
              </FactChip>
            )}
          </div>
        )}
        {clinic.care_model !== "unstated" && (
          <p className="mt-1.5 text-xs text-zinc-400">
            * Care model as stated by the clinic
            {clinic.care_model_source ? ` (${clinic.care_model_source})` : ""} — not verified by
            us.{" "}
            <Link href="/clinics/who-performs-your-surgery" className="underline">
              What this means
            </Link>
          </p>
        )}
        {(clinic.address || Object.keys(clinic.socials).length > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-500">
            {clinic.address && <span>{clinic.address}</span>}
            {Object.keys(clinic.socials).length > 0 && (
              <span className="flex flex-wrap gap-2">
                {Object.entries(clinic.socials).map(([network, url]) => (
                  <a
                    key={network}
                    href={url}
                    target="_blank"
                    rel="nofollow noopener"
                    className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs text-zinc-600 capitalize transition hover:border-emerald-400 hover:text-emerald-700"
                  >
                    {network === "x" ? "X" : network}
                  </a>
                ))}
              </span>
            )}
          </div>
        )}
        {clinic.partner && (
          <p className="mt-2 text-xs text-zinc-500">
            Disclosure: {BRAND.name} receives compensation from this clinic for introductions.
            Compensation never affects research summaries.
          </p>
        )}
        {clinic.founder_affiliated && (
          <p className="mt-2 text-xs text-zinc-500">
            Disclosure: the founder of {BRAND.name} has an ownership interest in this clinic.
          </p>
        )}

        {/* 2. What the community discusses */}
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-zinc-900">What public sources discuss</h2>
          {showProfile ? (
            <>
              {profile.is_demo && (
                <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  Demo placeholder — not a real summary of this clinic.
                </p>
              )}
              <p className="mt-3 text-zinc-700">{profile.overall}</p>
              <ThemeCards
                themes={profile.themes.map((theme) => ({
                  name: theme.name,
                  synthesis: theme.synthesis,
                  sourceCount: theme.sourceCount,
                  quotes: theme.quotes.map((quote) => {
                    const src = sourceById.get(quote.sourceId);
                    return {
                      text: quote.text,
                      href: src?.url ?? null,
                      label: src
                        ? `${src.author ?? src.kind}${src.published_at ? `, ${src.published_at.slice(0, 10)}` : ""}`
                        : "",
                    };
                  }),
                }))}
              />
              <p className="mt-3 text-xs text-zinc-400">
                Generated {new Date(profile.generated_at).toISOString().slice(0, 10)} · confidence:{" "}
                {profile.confidence}
                {isAdminPreview && profile.review_status !== "approved" && " · DRAFT PREVIEW"}
              </p>
            </>
          ) : (
            <p className="mt-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-600">
              {profile
                ? "Our written summary of public discussion about this clinic is waiting for human review — a person checks every summary before it is published."
                : "Research in progress — we're still collecting public discussion about this clinic."}
              {(caseLinks.length > 0 || sources.length > 0) &&
                " The documented cases and sources we've collected so far are below."}{" "}
              Or{" "}
              <Link href="/assessment" className="text-emerald-700 underline">
                start with a free assessment
              </Link>{" "}
              to find out what you actually need first.
            </p>
          )}
        </section>

        {/* 2b. Documented patient cases (quantitative; corpus facts only) */}
        {caseSummary && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold text-zinc-900">
              From documented patient cases
            </h2>
            <CaseStatCards
              stats={(
                [
                  { label: "Documented cases", value: caseSummary.caseCount },
                  caseSummary.graftMin != null && caseSummary.graftMax != null
                    ? {
                        label: "Reported graft counts",
                        value: 0,
                        text:
                          caseSummary.graftMin === caseSummary.graftMax
                            ? caseSummary.graftMin.toLocaleString()
                            : `${caseSummary.graftMin.toLocaleString()}–${caseSummary.graftMax.toLocaleString()}`,
                      }
                    : null,
                  caseSummary.graftMedian != null
                    ? { label: "Typical (median)", value: caseSummary.graftMedian, prefix: "~" }
                    : null,
                  caseSummary.longestFollowupMonths != null
                    ? {
                        label: "Longest follow-up",
                        value: caseSummary.longestFollowupMonths,
                        suffix: " mo",
                      }
                    : null,
                ] as (StatItem | null)[]
              ).filter((s): s is StatItem => s !== null)}
            />
            {caseSummary.techniques.length > 0 && (
              <p className="mt-2 text-sm text-zinc-600">
                Techniques mentioned in these posts: {caseSummary.techniques.join(", ")}
              </p>
            )}
            <p className="mt-2 text-xs text-zinc-400">
              Counted from public posts where patients documented their own procedure — not a
              representative sample (people who post publicly skew toward larger procedures and
              strong opinions), and not verified by us.
            </p>
          </section>
        )}

        {/* 2c. Patient-documented case threads (links out, attributed) */}
        {caseLinks.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold text-zinc-900">
              Patient-documented cases ({caseLinks.length})
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Public forum and Reddit threads where patients documented their own procedure at
              this clinic. Links go to the original posts; we don&apos;t verify the cases.
            </p>
            <CaseLinkRows
              items={caseLinks.map((c) => ({
                id: c.source_id,
                title: c.title,
                url: c.url,
                kind: c.kind,
                meta: [
                  c.grafts != null ? `${c.grafts.toLocaleString()} grafts` : null,
                  c.followup_months ? `${c.followup_months} mo` : null,
                  c.technique,
                  // Several threads by one patient count as one case.
                  distinctOtherThreads(c).length > 0
                    ? `${distinctOtherThreads(c).length + 1} threads`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · "),
              }))}
            />
          </section>
        )}

        {/* 3. Discussion volume */}
        {months.length > 1 && (
          <section className="mt-8">
            <h2 className="text-sm font-semibold tracking-wide text-zinc-400 uppercase">
              Public mentions collected per month
            </h2>
            <MentionsChart data={months} />
          </section>
        )}

        {/* 4. Sources */}
        {sources.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold text-zinc-900">Sources ({sources.length})</h2>
            <ul className="mt-3 space-y-2">
              {sources.slice(0, 30).map((s) => (
                <li key={s.id} className="text-sm">
                  <span className="mr-2 rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-500">
                    {s.kind}
                  </span>
                  <a href={s.url} target="_blank" rel="nofollow noopener" className="text-zinc-700 underline hover:text-zinc-900">
                    {s.title}
                  </a>
                  <span className="ml-2 text-xs text-zinc-400">
                    {s.author ? `${s.author} · ` : ""}
                    {s.published_at ? s.published_at.slice(0, 10) : ""}
                  </span>
                </li>
              ))}
            </ul>
            {sources.some((s) => s.url.includes("sacekimisonuclari.com")) && (
              <p className="mt-3 text-xs text-zinc-500">
                Forum thread data from{" "}
                <a
                  href="https://www.sacekimisonuclari.com"
                  target="_blank"
                  rel="noopener"
                  className="underline"
                >
                  sacekimisonuclari.com
                </a>
                , included with the site&apos;s permission.
              </p>
            )}
          </section>
        )}

        {/* 5. Clinic response */}
        <section className="mt-8 rounded-2xl border border-zinc-200 p-5">
          <h2 className="font-semibold text-zinc-900">Response from {clinic.name}</h2>
          <p className="mt-1.5 text-sm text-zinc-600">
            This clinic has not responded to this page. Clinics can reply or request corrections at{" "}
            <a href={`mailto:${BRAND.supportEmail}`} className="text-emerald-700 underline">
              {BRAND.supportEmail}
            </a>
            ; replies are published verbatim.
          </p>
        </section>

        {/* 6. CTA */}
        <section className="relative mt-8 overflow-hidden rounded-3xl bg-zinc-900 p-6 text-center text-white">
          <BorderBeam />
          <h2 className="text-xl font-semibold">Not sure you&apos;re even a candidate?</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-300">
            Before comparing clinics, find out where you stand. Free, 2 minutes, honest — including
            when surgery isn&apos;t the right next step.
          </p>
          <Link
            href={`/assessment?src=clinic_${clinic.slug}`}
            className="mt-4 inline-block rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400"
          >
            Get your free AI assessment →
          </Link>
        </section>

        {/* 7. Methodology footer */}
        <p className="mt-8 text-xs leading-relaxed text-zinc-500">
          This page summarizes publicly available discussion and is refreshed periodically. It is
          not a review, ranking, or endorsement, and not medical advice. Quotes belong to their
          authors and link to their sources.{" "}
          <Link href="/clinics/methodology" className="underline">
            Read our methodology
          </Link>
          .
        </p>
      </main>
    </div>
  );
}

function FactChip({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700"
    >
      {children}
    </span>
  );
}
