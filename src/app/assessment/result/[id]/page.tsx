import ClinicPicker, { PickerClinic } from "@/components/ClinicPicker";
import ResultView from "@/components/ResultView";
import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { matchCases, MatchedCase } from "@/lib/case-facts";
import { listRequestedClinics } from "@/lib/clinic-requests";
import { getAssessment } from "@/lib/db";
import { getProfile, listClinics } from "@/lib/discover-db";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = await getAssessment(id);
  if (!row) notFound();

  // Similar public cases, matched on clinical attributes from the estimate —
  // only for real (non-demo) results that produced a graft range or stage.
  const similarCases =
    row.ai_status === "ok" && row.ai_result
      ? await matchCases({
          graftRange: row.ai_result.graftRange,
          norwoodText: row.ai_result.norwood,
        })
      : [];

  // Patient-chosen introductions: offered ONLY to candidate outcomes. People
  // we told "medication first" or "not suitable" see no clinic picker — the
  // honesty holds in the conversion step too.
  const candidacy = row.ai_result?.candidacy;
  const isCandidate =
    row.ai_status === "ok" &&
    (candidacy === "good_candidate" || candidacy === "possible_candidate");
  let pickerClinics: PickerClinic[] = [];
  let alreadyRequested: string[] = [];
  if (isCandidate) {
    const clinics = await listClinics();
    pickerClinics = (
      await Promise.all(
        clinics.map(async (c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          location: [c.city, c.country].filter(Boolean).join(", "),
          verified: c.verification_status === "verified_partner",
          hasResearch: (await getProfile(c.id))?.review_status === "approved",
        })),
      )
    ).sort((a, b) => Number(b.verified) - Number(a.verified) || a.name.localeCompare(b.name));
    alreadyRequested = await listRequestedClinics(id);
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <ResultView
          firstName={row.name.split(" ")[0]}
          aiStatus={row.ai_status}
          result={row.ai_result}
          consentClinicSharing={row.consent_clinic_sharing}
        />
        {similarCases.length > 0 && <SimilarCases cases={similarCases} />}
        {isCandidate && pickerClinics.length > 0 && (
          <ClinicPicker
            assessmentId={id}
            clinics={pickerClinics}
            alreadyRequested={alreadyRequested}
            needsContact={!row.email}
          />
        )}
      </main>
    </div>
  );
}

function SimilarCases({ cases }: { cases: MatchedCase[] }) {
  return (
    <Reveal>
    <section className="mt-10">
      <h2 className="text-xl font-semibold text-zinc-900">
        Documented public cases with similar estimates
      </h2>
      <p className="mt-1 text-sm text-zinc-500">
        Real people documenting their own procedures on public forums, matched to your
        estimate by graft count and stage — not predictions of your outcome. Every case is
        different; links go to the original posts.
      </p>
      <ul className="mt-4 space-y-3">
        {cases.map((c) => (
          <li
            key={c.source_id}
            className="rounded-2xl border border-zinc-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md hover:shadow-emerald-900/5"
          >
            <a
              href={c.url}
              target="_blank"
              rel="nofollow noopener"
              className="font-medium text-zinc-900 underline-offset-2 hover:underline"
            >
              {c.title}
            </a>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600">
              {c.grafts != null && <span>{c.grafts.toLocaleString()} grafts</span>}
              {c.norwood != null && <span>Norwood {c.norwood}</span>}
              {c.technique && <span>{c.technique}</span>}
              {c.followup_months != null && c.followup_months > 0 && (
                <span>updates to {c.followup_months} months</span>
              )}
              <span className="text-zinc-400">
                {c.author ?? c.kind} ·{" "}
                <Link href={`/clinics/${c.clinic_slug}`} className="underline">
                  {c.clinic_name}
                </Link>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-zinc-400">
        Shown for research only. These posts are from their original authors; we link rather
        than republish, and inclusion is not an endorsement of any clinic.
      </p>
    </section>
    </Reveal>
  );
}
