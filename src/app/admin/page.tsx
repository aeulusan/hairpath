import { listAssessments } from "@/lib/db";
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

  const rows = listAssessments();

  return (
    <Shell>
      <p className="mb-6 text-sm text-zinc-500">
        {rows.length} lead{rows.length === 1 ? "" : "s"}
      </p>
      <div className="space-y-4">
        {rows.map((row) => (
          <div key={row.id} className="rounded-xl border border-zinc-200 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="font-semibold text-zinc-900">{row.name}</span>{" "}
                <span className="text-sm text-zinc-500">
                  {row.email}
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
    </Shell>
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
