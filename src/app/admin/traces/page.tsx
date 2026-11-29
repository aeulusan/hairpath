import { estimateCostUsd, listAiTraces } from "@/lib/ai-trace";

export const dynamic = "force-dynamic";

// AI observability console: every Anthropic call with tokens, cost, latency,
// and the full raw response. Token-gated like /admin. Traces contain health
// data, so this stays local — no third-party trace export.

export default async function TracesPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const expected = process.env.ADMIN_TOKEN;

  if (!expected || token !== expected) {
    return (
      <Shell>
        <p className="text-sm text-red-600">Invalid or missing token.</p>
      </Shell>
    );
  }

  const traces = await listAiTraces(100);
  const totalCost = traces.reduce((sum, t) => sum + (estimateCostUsd(t) ?? 0), 0);
  const totalIn = traces.reduce((s, t) => s + (t.inputTokens ?? 0), 0);
  const totalOut = traces.reduce((s, t) => s + (t.outputTokens ?? 0), 0);

  return (
    <Shell>
      <p className="mb-6 text-sm text-zinc-500">
        Last {traces.length} AI calls · {totalIn.toLocaleString()} input /{" "}
        {totalOut.toLocaleString()} output tokens · est. ${totalCost.toFixed(4)}{" "}
        ·{" "}
        <a href={`/admin?token=${encodeURIComponent(token)}`} className="text-emerald-700 underline">
          back to leads
        </a>
      </p>
      <div className="space-y-3">
        {traces.map((t) => {
          const cost = estimateCostUsd(t);
          return (
            <details key={t.id} className="rounded-xl border border-zinc-200 p-4">
              <summary className="cursor-pointer select-none">
                <span
                  className={`mr-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                    t.status === "ok"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {t.status}
                </span>
                <span className="font-medium text-zinc-900">{t.caller}</span>
                {t.refId && <span className="text-zinc-500"> · {t.refId}</span>}
                <span className="text-sm text-zinc-500">
                  {" "}
                  · {t.model}
                  {t.promptVersion && ` (${t.promptVersion})`} ·{" "}
                  {new Date(t.created_at).toLocaleString()}
                </span>
              </summary>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600">
                <span>in: {t.inputTokens ?? "—"} tok</span>
                <span>out: {t.outputTokens ?? "—"} tok</span>
                {(t.cacheReadTokens ?? 0) > 0 && <span>cache read: {t.cacheReadTokens} tok</span>}
                <span>{(t.durationMs / 1000).toFixed(1)}s</span>
                {cost != null && <span>est. ${cost.toFixed(4)}</span>}
                {t.stopReason && <span>stop: {t.stopReason}</span>}
              </div>
              {t.error && <p className="mt-2 text-sm text-red-600">{t.error}</p>}
              <h3 className="mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Request summary
              </h3>
              <pre className="mt-1 overflow-x-auto rounded bg-zinc-50 p-3 text-xs text-zinc-700">
                {JSON.stringify(t.requestSummary, null, 2)}
              </pre>
              {t.responseRaw != null && (
                <>
                  <h3 className="mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    Raw response content
                  </h3>
                  <pre className="mt-1 max-h-96 overflow-auto rounded bg-zinc-50 p-3 text-xs text-zinc-700">
                    {JSON.stringify(t.responseRaw, null, 2)}
                  </pre>
                </>
              )}
            </details>
          );
        })}
        {traces.length === 0 && (
          <p className="text-sm text-zinc-500">No AI calls recorded yet.</p>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="mb-1 text-2xl font-bold text-zinc-900">AI traces</h1>
      {children}
    </div>
  );
}
