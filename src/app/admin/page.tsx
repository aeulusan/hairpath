import { requestsByAssessment } from "@/lib/clinic-requests";
import { listAssessments } from "@/lib/db";
import { getProfile, listClinics, listSources, seedClinics } from "@/lib/discover-db";
import { LEAD_STATUSES } from "@/lib/types";

export const dynamic = "force-dynamic";

// Minimal operator console for manual lead routing (the "be the routing engine
// by hand" phase). Token-gated via ADMIN_TOKEN. Replace with real auth +
// clinic portal before anyone but the founder uses it.

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const expected = process.env.ADMIN_TOKEN;

  if (!expected) {
    return (
      <Shell>
        <p className="text-sm text-zinc-600">
          Set <code className="font-mono">ADMIN_TOKEN</code> in{" "}
          <code className="font-mono">.env.local</code>, then open{" "}
          <code className="font-mono">/admin?token=&lt;value&gt;</code>.
        </p>
      </Shell>
    );
  }
  if (token !== expected) {
    return (
      <Shell>
        <p className="text-sm text-red-600">Invalid or missing token.</p>
      </Shell>
    );
  }

  const rows = await listAssessments();
  const requested = await requestsByAssessment();

  return (
    <Shell>
      <p className="mb-6 text-sm text-zinc-500">
        {rows.length} lead{rows.length === 1 ? "" : "s"} ·{" "}
        <a
          href={`/admin/traces?token=${encodeURIComponent(token)}`}
          className="text-emerald-700 underline"
        >
          AI traces
        </a>
      </p>
      <div className="space-y-4">
        {rows.map((row) => (
          <div key={row.id} className="rounded-xl border border-zinc-200 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="font-semibold text-zinc-900">
                  {row.name || "(anonymous)"}
                </span>{" "}
                <span className="text-sm text-zinc-500">
                  {row.email || "no contact on file"}
                  {row.phone && ` · ${row.phone}`}
                  {row.country && ` · ${row.country}`}
                </span>
              </div>
              <span className="text-xs text-zinc-400">
                {new Date(row.created_at).toLocaleString()}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600">
              <span>Age {row.intake.ageBand}</span>
              <span>Budget ${row.intake.budgetBandUsd}</span>
              <span>Timing: {row.intake.travelWindow}</span>
              <span>
                Meds: {row.intake.medsTried.join(", ") || "none"}
              </span>
              <span
                className={
                  row.consent_clinic_sharing
                    ? "font-medium text-emerald-700"
                    : "text-zinc-400"
                }
              >
                {row.consent_clinic_sharing
                  ? "✓ Consented to clinic sharing"
                  : "No clinic-sharing consent — do not forward"}
              </span>
            </div>

            {(requested.get(row.id) ?? []).length > 0 && (
              <p className="mt-2 rounded-lg bg-violet-50 px-3 py-2 text-sm font-medium text-violet-900">
                Introductions:{" "}
                {requested
                  .get(row.id)!
                  .map((r) => `${r.name} (${r.status})`)
                  .join(", ")}
                {" — "}
                {requested.get(row.id)!.some((r) => r.status === "requested")
                  ? "clinics marked 'requested' have no contact email on file; forward manually."
                  : "notified clinics see details only after accepting."}
              </p>
            )}

            {row.ai_result ? (
              <p className="mt-2 text-sm text-zinc-700">
                <span className="font-medium">{row.ai_result.norwood}</span> ·{" "}
                {row.ai_result.candidacy}
                {row.ai_result.graftRange &&
                  ` · ${row.ai_result.graftRange.min}–${row.ai_result.graftRange.max} grafts`}{" "}
                · confidence {row.ai_result.confidence}
                {row.ai_status === "mock" && " · (demo result)"}
              </p>
            ) : (
              <p className="mt-2 text-sm text-red-600">
                AI: {row.ai_status}
                {row.ai_error && ` — ${row.ai_error}`}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex gap-2">
                {row.photos.map((photo) => (
                  <a
                    key={photo.angle}
                    href={`/api/admin/photo?id=${row.id}&angle=${photo.angle}&token=${encodeURIComponent(token)}`}
                    target="_blank"
                    className="text-sm text-emerald-700 underline"
                  >
                    {photo.angle}
                  </a>
                ))}
              </div>
              <form
                action="/api/admin/status"
                method="POST"
                className="ml-auto flex items-center gap-2"
              >
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="token" value={token} />
                <select
                  name="status"
                  defaultValue={row.status}
                  className="rounded border border-zinc-300 px-2 py-1 text-sm"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button className="rounded bg-zinc-900 px-3 py-1 text-sm font-medium text-white">
                  Update
                </button>
              </form>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="text-sm text-zinc-500">No leads yet.</p>
        )}
      </div>

      <DiscoverSection token={token} />
    </Shell>
  );
}

async function DiscoverSection({ token }: { token: string }) {
  await seedClinics();
  const clinics = await listClinics();
  const details = new Map(
    await Promise.all(
      clinics.map(async (c) => {
        const [profile, sources] = await Promise.all([getProfile(c.id), listSources(c.id)]);
        return [c.id, { profile, sourceCount: sources.length }] as const;
      }),
    ),
  );
  return (
    <div className="mt-12">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-zinc-900">Discover — clinic profiles</h2>
        <form action={`/api/admin/ingest?token=${encodeURIComponent(token)}&redirect=1`} method="POST">
          <button className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700">
            Run ingestion now
          </button>
        </form>
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        Profiles publish only after approval. Demo profiles (no API key) are placeholders and should
        not be approved in production.
      </p>
      <div className="mt-4 space-y-2">
        {clinics.map((clinic) => {
          const { profile, sourceCount } = details.get(clinic.id) ?? {
            profile: null,
            sourceCount: 0,
          };
          return (
            <div
              key={clinic.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 p-3 text-sm"
            >
              <a href={`/clinics/${clinic.slug}`} className="font-medium text-zinc-900 hover:underline">
                {clinic.name}
              </a>
              {clinic.founder_affiliated && (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800">
                  founder-affiliated
                </span>
              )}
              <span className="text-zinc-500">{sourceCount} sources</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  !profile
                    ? "bg-zinc-100 text-zinc-500"
                    : profile.review_status === "approved"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                }`}
              >
                {!profile ? "no profile" : profile.review_status}
                {profile?.is_demo ? " (demo)" : ""}
              </span>
              {profile && (
                <form action="/api/admin/discover" method="POST" className="ml-auto">
                  <input type="hidden" name="token" value={token} />
                  <input type="hidden" name="clinic_id" value={clinic.id} />
                  <input
                    type="hidden"
                    name="action"
                    value={profile.review_status === "approved" ? "unpublish" : "approve"}
                  />
                  <button className="rounded bg-zinc-900 px-3 py-1 text-xs font-medium text-white">
                    {profile.review_status === "approved" ? "Unpublish" : "Approve"}
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="mb-1 text-2xl font-bold text-zinc-900">Leads</h1>
      {children}
    </div>
  );
}
