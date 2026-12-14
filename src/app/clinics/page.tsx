import ClinicIndexList from "@/components/clinic/ClinicIndexList";
import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import { CARE_MODEL_LABELS } from "@/lib/clinic-facts";
import { CareModel, getProfile, listClinics, mentionCounts, seedClinics } from "@/lib/discover-db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Hair Transplant Clinic Research — ${BRAND.name}`,
  description:
    "Neutral research summaries of public discussion about hair transplant clinics — sources linked, methodology disclosed.",
  alternates: { canonical: "https://www.hairpath.io/clinics" },
};

export default async function ClinicsIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; technique?: string; care?: string }>;
}) {
  const filters = await searchParams;
  await seedClinics();
  const clinics = await listClinics();
  const counts = await mentionCounts();

  const countries = [...new Set(clinics.map((c) => c.country).filter((c): c is string => !!c))].sort();
  const techniques = [...new Set(clinics.flatMap((c) => c.techniques))].sort();
  const careModels = [...new Set(clinics.map((c) => c.care_model).filter((m) => m !== "unstated"))];

  const filtered = clinics.filter(
    (c) =>
      (!filters.country || c.country === filters.country) &&
      (!filters.technique || c.techniques.includes(filters.technique)) &&
      (!filters.care || c.care_model === filters.care),
  );
  const ranked = (
    await Promise.all(
      filtered.map(async (c) => {
        const m = counts.get(c.id) ?? { recent: 0, prior: 0, total: 0 };
        const profile = await getProfile(c.id);
        return { clinic: c, ...m, published: profile?.review_status === "approved" };
      }),
    )
  ).sort((a, b) => b.recent - a.recent || b.total - a.total);

  // Chip href: toggles its own param, keeps the others.
  const chipHref = (key: "country" | "technique" | "care", value: string) => {
    const next = new URLSearchParams();
    for (const k of ["country", "technique", "care"] as const) {
      const v = k === key ? (filters[k] === value ? undefined : value) : filters[k];
      if (v) next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `/clinics?${qs}` : "/clinics";
  };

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
        <Reveal>
          <h1 className="font-display text-5xl text-zinc-950">Clinic research</h1>
          <p className="mt-2 max-w-2xl text-zinc-600">
            What public videos, articles, and news actually say about hair transplant clinics —
            summarized neutrally, every source linked.{" "}
            <Link href="/clinics/methodology" className="text-emerald-700 underline">
              How we do this
            </Link>
            . Or browse the{" "}
            <Link href="/cases" className="text-emerald-700 underline">
              documented-cases index
            </Link>{" "}
            — patient-posted result threads with graft counts, follow-ups, and stated prices.
          </p>
        </Reveal>

        {(countries.length > 1 || techniques.length > 0 || careModels.length > 0) && (
          <div className="mt-6 space-y-2">
            {countries.length > 1 && (
              <FilterRow label="Location">
                {countries.map((c) => (
                  <FilterChip key={c} href={chipHref("country", c)} active={filters.country === c}>
                    {c}
                  </FilterChip>
                ))}
              </FilterRow>
            )}
            {techniques.length > 0 && (
              <FilterRow label="Technique">
                {techniques.map((t) => (
                  <FilterChip
                    key={t}
                    href={chipHref("technique", t)}
                    active={filters.technique === t}
                  >
                    {t}
                  </FilterChip>
                ))}
              </FilterRow>
            )}
            {careModels.length > 0 && (
              <>
                <FilterRow label="Care model" note="as stated by each clinic">
                  {careModels.map((m) => (
                    <FilterChip key={m} href={chipHref("care", m)} active={filters.care === m}>
                      {CARE_MODEL_LABELS[m as CareModel]}
                    </FilterChip>
                  ))}
                </FilterRow>
                <p className="text-xs text-zinc-500 sm:pl-24">
                  Care model = who the clinic says performs the surgery (doctor vs. technicians)
                  — the most discussed question in patient communities.{" "}
                  <Link href="/clinics/who-performs-your-surgery" className="text-emerald-700 underline">
                    What these labels mean and what to ask
                  </Link>
                </p>
              </>
            )}
            {(filters.country || filters.technique || filters.care) && (
              <Link href="/clinics" className="inline-block text-xs text-zinc-500 underline">
                clear filters
              </Link>
            )}
          </div>
        )}

        {/* Founder-affiliated clinic, pinned above the ranking — a disclosed
            placement, never a ranking result. The neutral list below is
            untouched and still includes it at whatever rank it earns. */}
        {ranked
          .filter(({ clinic }) => clinic.founder_affiliated)
          .map(({ clinic, recent, total, published }) => (
            <Reveal key={clinic.id}>
              <section className="mt-10">
                <h2 className="text-sm font-semibold tracking-wide text-violet-500 uppercase">
                  Founder-affiliated clinic
                </h2>
                <Link
                  href={`/clinics/${clinic.slug}`}
                  className="group mt-3 flex flex-wrap items-center gap-3 rounded-3xl border border-violet-200 bg-violet-50/40 px-5 py-4 transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-violet-900/5"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-zinc-900">{clinic.name}</span>
                    {(clinic.city || clinic.country) && (
                      <span className="ml-2 text-sm text-zinc-500">
                        {[clinic.city, clinic.country].filter(Boolean).join(", ")}
                      </span>
                    )}
                  </div>
                  <span className="ml-auto text-sm text-zinc-500">
                    {recent > 0 && <span className="font-medium text-zinc-700">{recent} recent · </span>}
                    {total} source{total === 1 ? "" : "s"}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      published ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {published ? "summary available" : "research in progress"}
                  </span>
                  <span className="text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-violet-600">
                    →
                  </span>
                </Link>
                <p className="mt-2 text-xs text-zinc-500">
                  Pinned here because {BRAND.name}&apos;s founder is affiliated with this clinic —
                  a disclosed placement, not a ranking. It appears in the list below at whatever
                  position the data gives it, and its research summary is held to the same{" "}
                  <Link href="/clinics/methodology" className="underline">
                    methodology
                  </Link>{" "}
                  as every other clinic.{" "}
                  <Link href="/about" className="underline">
                    Full disclosure
                  </Link>
                  .
                </p>
              </section>
            </Reveal>
          ))}

        <h2 className="mt-10 text-sm font-semibold tracking-wide text-zinc-400 uppercase">
          Most discussed recently
        </h2>
        <ClinicIndexList
          rows={ranked.map(({ clinic, recent, prior, total, published }) => ({
            id: clinic.id,
            slug: clinic.slug,
            name: clinic.name,
            location: [clinic.city, clinic.country].filter(Boolean).join(", "),
            founderAffiliated: clinic.founder_affiliated,
            rising: recent > prior && recent >= 3,
            recent,
            total,
            published,
          }))}
        />

        {ranked.length === 0 && (
          <p className="mt-6 text-sm text-zinc-500">
            No clinics match these filters.{" "}
            <Link href="/clinics" className="text-emerald-700 underline">
              Clear filters
            </Link>
          </p>
        )}

        <p className="mt-6 text-xs text-zinc-500">
          Mention counts reflect public sources collected by our pipeline, not overall popularity.
          Care model and techniques are as stated by each clinic, not verified by us. Summaries are
          educational research, not reviews or medical advice.
        </p>
      </main>
    </div>
  );
}

function FilterRow({
  label,
  note,
  children,
}: {
  label: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-24 shrink-0 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
        {label}
      </span>
      {children}
      {note && <span className="text-xs text-zinc-400">({note})</span>}
    </div>
  );
}

function FilterChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
        active
          ? "border-zinc-900 bg-zinc-900 text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
      }`}
    >
      {children}
    </Link>
  );
}
