import { BRAND } from "@/config/brand";
import { getProfile, listClinics, mentionCounts, seedClinics } from "@/lib/discover-db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Hair Transplant Clinic Research — ${BRAND.name}`,
  description:
    "Neutral research summaries of public discussion about hair transplant clinics — sources linked, methodology disclosed.",
};

export default function ClinicsIndexPage() {
  seedClinics();
  const clinics = listClinics();
  const counts = mentionCounts();

  const ranked = clinics
    .map((c) => {
      const m = counts.get(c.id) ?? { recent: 0, prior: 0, total: 0 };
      return { clinic: c, ...m, published: getProfile(c.id)?.review_status === "approved" };
    })
    .sort((a, b) => b.recent - a.recent || b.total - a.total);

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

      <main className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="font-display text-5xl text-zinc-950">Clinic research</h1>
        <p className="mt-2 max-w-2xl text-zinc-600">
          What public videos, articles, and news actually say about hair transplant clinics —
          summarized neutrally, every source linked.{" "}
          <Link href="/clinics/methodology" className="text-emerald-700 underline">
            How we do this
          </Link>
          .
        </p>

        <h2 className="mt-10 text-sm font-semibold tracking-wide text-zinc-400 uppercase">
          Most discussed recently
        </h2>
        <div className="mt-3 divide-y divide-zinc-100 rounded-2xl border border-zinc-200">
          {ranked.map(({ clinic, recent, prior, total, published }) => (
            <Link
              key={clinic.id}
              href={`/clinics/${clinic.slug}`}
              className="flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-zinc-50"
            >
              <div className="min-w-0">
                <span className="font-semibold text-zinc-900">{clinic.name}</span>
                <span className="ml-2 text-sm text-zinc-500">
                  {[clinic.city, clinic.country].filter(Boolean).join(", ")}
                </span>
              </div>
              {clinic.founder_affiliated && (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800">
                  founder-affiliated
                </span>
              )}
              {recent > prior && recent >= 3 && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                  ↑ rising
                </span>
              )}
              <span className="ml-auto text-sm text-zinc-500">
                {recent > 0 && (
                  <span className="font-medium text-zinc-700">{recent} recent · </span>
                )}
                {total} source{total === 1 ? "" : "s"}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  published ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                }`}
              >
                {published ? "summary available" : "research in progress"}
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-6 text-xs text-zinc-500">
          Mention counts reflect public sources collected by our pipeline, not overall popularity.
          Summaries are educational research, not reviews or medical advice.
        </p>
      </main>
    </div>
  );
}
