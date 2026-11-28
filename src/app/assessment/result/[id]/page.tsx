import { BRAND } from "@/config/brand";
import { getAssessment } from "@/lib/db";
import type { AiResult } from "@/lib/types";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const CANDIDACY_COPY: Record<
  AiResult["candidacy"],
  { label: string; tone: string; blurb: string }
> = {
  good_candidate: {
    label: "Likely a good candidate",
    tone: "bg-emerald-50 text-emerald-900 border-emerald-200",
    blurb:
      "Based on your photos and answers, a transplant looks like a realistic option worth discussing with a doctor.",
  },
  possible_candidate: {
    label: "Possibly a candidate",
    tone: "bg-amber-50 text-amber-900 border-amber-200",
    blurb:
      "There are open questions a doctor needs to assess before surgery makes sense.",
  },
  medical_first: {
    label: "Medication first",
    tone: "bg-sky-50 text-sky-900 border-sky-200",
    blurb:
      "Stabilizing your hair loss with medication is likely the right first step — surgery now could mean chasing ongoing loss.",
  },
  not_suitable: {
    label: "A transplant doesn't look suitable",
    tone: "bg-zinc-100 text-zinc-800 border-zinc-200",
    blurb:
      "Based on what's visible, surgery isn't a promising option. A dermatologist can advise on alternatives.",
  },
  insufficient_photos: {
    label: "Photos weren't clear enough",
    tone: "bg-zinc-100 text-zinc-800 border-zinc-200",
    blurb:
      "We couldn't assess reliably from these photos. Retake them in brighter light and try again.",
  },
};

export default async function ResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = getAssessment(id);
  if (!row) notFound();

  const result = row.ai_result;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="text-2xl font-bold text-zinc-900">
          Your assessment, {row.name.split(" ")[0]}
        </h1>

        {row.ai_status === "mock" && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            Demo mode: this is a sample result (no ANTHROPIC_API_KEY configured).
          </p>
        )}

        {row.ai_status === "error" && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            The analysis couldn&apos;t be completed. Our team has your submission
            and will follow up by email.
          </p>
        )}

        {result && (
          <div className="mt-6 space-y-5">
            <div
              className={`rounded-2xl border p-5 ${CANDIDACY_COPY[result.candidacy].tone}`}
            >
              <p className="text-sm font-medium opacity-70">Overall</p>
              <p className="mt-0.5 text-xl font-semibold">
                {CANDIDACY_COPY[result.candidacy].label}
              </p>
              <p className="mt-1.5 text-sm">
                {CANDIDACY_COPY[result.candidacy].blurb}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard label="Estimated stage" value={result.norwood} />
              <StatCard
                label="Estimated grafts (one session)"
                value={
                  result.graftRange
                    ? `${result.graftRange.min.toLocaleString()}–${result.graftRange.max.toLocaleString()}`
                    : "—"
                }
              />
            </div>

            {result.observations.length > 0 && (
              <section className="rounded-2xl border border-zinc-200 p-5">
                <h2 className="font-semibold text-zinc-900">What we observed</h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-zinc-700">
                  {result.observations.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </section>
            )}

            {result.redFlags.length > 0 && (
              <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h2 className="font-semibold text-amber-900">
                  Worth raising with a doctor
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-amber-900">
                  {result.redFlags.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-2xl border border-zinc-200 p-5">
              <h2 className="font-semibold text-zinc-900">Recommended next step</h2>
              <p className="mt-1.5 text-sm text-zinc-700">
                {result.recommendedNextStep}
              </p>
              <p className="mt-2 text-xs text-zinc-400">
                Confidence: {result.confidence}
              </p>
            </section>

            <section className="rounded-2xl bg-zinc-900 p-5 text-white">
              {row.consent_clinic_sharing ? (
                <>
                  <h2 className="font-semibold">What happens now</h2>
                  <p className="mt-1.5 text-sm text-zinc-300">
                    Your case will be shared with verified clinics that match your
                    situation and budget. A clinic&apos;s medical team reviews your
                    photos and contacts you with a doctor-confirmed plan — usually
                    within 1–2 business days.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-semibold">Want a doctor-reviewed plan?</h2>
                  <p className="mt-1.5 text-sm text-zinc-300">
                    You chose not to share your case with clinics — nothing has
                    been sent. If you&apos;d like verified clinics to review your
                    photos and send a real quote, reply to your confirmation email
                    and we&apos;ll arrange it.
                  </p>
                </>
              )}
            </section>
          </div>
        )}

        <p className="mt-8 text-xs text-zinc-500">
          This is an educational estimate generated by AI from your photos and
          answers. It is not a diagnosis, medical advice, or a treatment
          recommendation. Final assessment always comes from a licensed physician.
        </p>
      </main>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 p-5">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-zinc-900">{value}</p>
    </div>
  );
}
