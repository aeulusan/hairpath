import { BRAND } from "@/config/brand";
import { clinicCaseSummary, listClinicCases } from "@/lib/case-facts";
import { CARE_MODEL_LABELS } from "@/lib/clinic-facts";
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
  return {
    title: `${clinic.name} Hair Transplant — What People Actually Say (${new Date().getFullYear()})`,
    description: `Neutral summary of public discussion about ${clinic.name}: themes, quotes, and every source linked.`,
  };
}

const VERIFICATION_BADGE = {
  verified_partner: { label: "Verified partner", cls: "bg-emerald-100 text-emerald-800" },
  in_progress: { label: "Evaluation in progress", cls: "bg-amber-100 text-amber-800" },
  none: { label: "Not yet evaluated", cls: "bg-zinc-100 text-zinc-600" },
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
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>
            {badge.label}
          </span>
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
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600">
            {clinic.founded_year && <span>Founded {clinic.founded_year}</span>}
            {clinic.techniques.length > 0 && <span>{clinic.techniques.join(" · ")}</span>}
            {clinic.languages.length > 0 && <span>Languages: {clinic.languages.join(", ")}</span>}
            {clinic.care_model !== "unstated" && (
              <span>
                Care model: {CARE_MODEL_LABELS[clinic.care_model]}{" "}
                <span className="text-zinc-400">
                  (as stated by the clinic{clinic.care_model_source ? ` — ${clinic.care_model_source}` : ""})
                </span>
              </span>
            )}
          </div>
        )}
        {(clinic.address || Object.keys(clinic.socials).length > 0) && (
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-500">
            {clinic.address && <span>{clinic.address}</span>}
            {Object.entries(clinic.socials).map(([network, url]) => (
              <a
                key={network}
                href={url}
                target="_blank"
                rel="nofollow noopener"
                className="text-emerald-700 underline capitalize"
              >
                {network === "x" ? "X" : network}
              </a>
            ))}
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
              <div className="mt-5 space-y-5">
                {profile.themes.map((theme) => (
                  <div key={theme.name} className="rounded-2xl border border-zinc-200 p-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-semibold text-zinc-900">{theme.name}</h3>
                      <span className="text-xs whitespace-nowrap text-zinc-400">
                        {theme.sourceCount} source{theme.sourceCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-zinc-700">{theme.synthesis}</p>
                    {theme.quotes.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {theme.quotes.map((quote, qi) => {
                          const src = sourceById.get(quote.sourceId);
                          return (
                            <li key={qi} className="border-l-2 border-emerald-300 pl-3 text-sm">
                              <span className="text-zinc-600 italic">“{quote.text}”</span>
                              {src && (
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="nofollow noopener"
                                  className="ml-2 text-xs text-emerald-700 underline"
                                >
                                  {src.author ?? src.kind}
                                  {src.published_at ? `, ${src.published_at.slice(0, 10)}` : ""}
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-zinc-400">
                Generated {new Date(profile.generated_at).toISOString().slice(0, 10)} · confidence:{" "}
                {profile.confidence}
                {isAdminPreview && profile.review_status !== "approved" && " · DRAFT PREVIEW"}
              </p>
            </>
          ) : (
            <p className="mt-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-600">
              Research in progress — we&apos;re collecting public discussion about this clinic.
              Check back soon, or{" "}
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
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Documented cases" value={String(caseSummary.caseCount)} />
              {caseSummary.graftMin != null && caseSummary.graftMax != null && (
                <StatCard
                  label="Reported graft counts"
                  value={
                    caseSummary.graftMin === caseSummary.graftMax
                      ? caseSummary.graftMin.toLocaleString()
                      : `${caseSummary.graftMin.toLocaleString()}–${caseSummary.graftMax.toLocaleString()}`
                  }
                />
              )}
              {caseSummary.graftMedian != null && (
                <StatCard
                  label="Typical (median)"
                  value={`~${caseSummary.graftMedian.toLocaleString()}`}
                />
              )}
              {caseSummary.longestFollowupMonths != null && (
                <StatCard
                  label="Longest follow-up"
                  value={`${caseSummary.longestFollowupMonths} months`}
                />
              )}
            </div>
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
            <ul className="mt-3 space-y-2">
              {caseLinks.map((c) => (
                <li key={c.source_id} className="text-sm">
                  <span className="mr-2 rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-500">
                    {c.kind}
                  </span>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="nofollow noopener"
                    className="text-zinc-700 underline hover:text-zinc-900"
                  >
                    {c.title}
                  </a>
                  <span className="ml-2 text-xs text-zinc-400">
                    {[
                      c.grafts != null ? `${c.grafts.toLocaleString()} grafts` : null,
                      c.followup_months ? `${c.followup_months} mo follow-up` : null,
                      c.technique,
                      c.author,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 3. Discussion volume */}
        {months.length > 1 && (
          <section className="mt-8">
            <h2 className="text-sm font-semibold tracking-wide text-zinc-400 uppercase">
              Public mentions collected per month
            </h2>
            <Sparkline data={months} />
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
        <section className="mt-8 rounded-3xl bg-zinc-900 p-6 text-center text-white">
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

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 p-4">
      <p className="text-lg font-semibold text-zinc-900">{value}</p>
      <p className="mt-0.5 text-xs text-zinc-500">{label}</p>
    </div>
  );
}

function Sparkline({ data }: { data: { month: string; count: number }[] }) {
  const w = 560;
  const h = 80;
  const max = Math.max(...data.map((d) => d.count), 1);
  const step = w / Math.max(data.length - 1, 1);
  const points = data
    .map((d, i) => `${(i * step).toFixed(1)},${(h - 8 - (d.count / max) * (h - 20)).toFixed(1)}`)
    .join(" ");
  return (
    <div className="mt-3 rounded-2xl border border-zinc-200 p-4">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
        <polyline points={points} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((d, i) => (
          <circle
            key={d.month}
            cx={(i * step).toFixed(1)}
            cy={(h - 8 - (d.count / max) * (h - 20)).toFixed(1)}
            r="3"
            fill="#10b981"
          />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-zinc-400">
        <span>{data[0]?.month}</span>
        <span>{data[data.length - 1]?.month}</span>
      </div>
    </div>
  );
}
