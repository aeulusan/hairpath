import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { getRequestByToken } from "@/lib/clinic-requests";
import { getAssessment } from "@/lib/db";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

// Clinic-facing introduction page, two-step disclosure. Before acceptance:
// anonymous summary + an explicit accept button. After acceptance: the full
// case — assessment, patient contact, photos (via token-authorized endpoint).

export default async function IntroPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const request = await getRequestByToken(token);
  if (!request) notFound();
  const row = await getAssessment(request.assessment_id);
  if (!row?.ai_result) notFound();
  const r = row.ai_result;
  const accepted = request.status === "accepted";

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">{BRAND.name}</span>
        <span className="text-sm text-zinc-500">Patient introduction for {request.clinic_name}</span>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="font-display text-3xl text-zinc-950">
          A patient chose {request.clinic_name}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          This patient researched clinics on {BRAND.name} and asked us to introduce their case
          to you. The introduction is free; the patient selected your clinic themselves.
        </p>

        <Reveal>
        <section className="mt-6 rounded-3xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-900">Case summary</h2>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm text-zinc-700">
            <span>Age band: {row.intake.ageBand}</span>
            <span>Sex: {row.intake.sex}</span>
            <span>Loss duration: {row.intake.lossDuration}</span>
            <span>Meds tried: {row.intake.medsTried.join(", ") || "none"}</span>
            <span>Budget (USD): {row.intake.budgetBandUsd}</span>
            <span>Timing: {row.intake.travelWindow}</span>
          </div>
          <p className="mt-3 text-sm text-zinc-700">
            <span className="font-medium">{r.norwood}</span> · {r.candidacy}
            {r.graftRange && ` · est. ${r.graftRange.min}–${r.graftRange.max} grafts`} ·
            confidence {r.confidence}
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            AI-assisted educational estimate provided to the patient; not a diagnosis. Your own
            medical assessment governs.
          </p>
        </section>
        </Reveal>

        {!accepted ? (
          <section className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <h2 className="font-semibold text-zinc-900">
              Accept to see photos and contact details
            </h2>
            <p className="mt-1.5 text-sm text-zinc-700">
              By accepting, you agree to use the patient&apos;s details and photos only to
              respond to this inquiry, and to delete them on the patient&apos;s request.
            </p>
            <form action={`/api/intro/accept`} method="POST" className="mt-4">
              <input type="hidden" name="token" value={token} />
              <button className="rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
                Accept introduction
              </button>
            </form>
          </section>
        ) : (
          <>
            <section className="mt-6 rounded-2xl border border-zinc-200 p-5">
              <h2 className="font-semibold text-zinc-900">Patient contact</h2>
              <p className="mt-2 text-sm text-zinc-700">
                {row.name} ·{" "}
                <a href={`mailto:${row.email}`} className="text-emerald-700 underline">
                  {row.email}
                </a>
                {row.phone && ` · ${row.phone}`}
                {row.country && ` · ${row.country}`}
              </p>
              {row.intake.notes && (
                <p className="mt-2 text-sm text-zinc-600">Notes: {row.intake.notes}</p>
              )}
            </section>
            <section className="mt-6">
              <h2 className="font-semibold text-zinc-900">Photos</h2>
              <div className="mt-3 flex flex-wrap gap-3">
                {row.photos.map((p) => (
                  <a
                    key={p.angle}
                    href={`/api/intro-photo?token=${encodeURIComponent(token)}&angle=${encodeURIComponent(p.angle)}`}
                    target="_blank"
                    className="rounded-xl border border-zinc-200 px-4 py-2 text-sm text-emerald-700 underline"
                  >
                    {p.angle}
                  </a>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-400">
                Photo links are time-limited. Accepted{" "}
                {request.accepted_at ? new Date(request.accepted_at).toLocaleString() : ""}.
              </p>
            </section>
          </>
        )}

        <p className="mt-8 text-xs text-zinc-500">
          Questions, corrections, or to decline after accepting:{" "}
          <a href={`mailto:${BRAND.supportEmail}`} className="underline">
            {BRAND.supportEmail}
          </a>
        </p>
      </main>
    </div>
  );
}
