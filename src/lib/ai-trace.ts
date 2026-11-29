import { query } from "./data";

// Local AI observability: every Anthropic call is recorded in our own
// database, so the full exchange stays on our infrastructure (traces include
// health data — they must never go to a third-party observability SaaS).
// Photos are summarized (angle + byte size), never stored in traces: the
// originals already live in the assessment row / in photo storage.

export type AiCaller = "assessment" | "discover_profile" | "case_extraction";

export interface AiTraceRecord {
  caller: AiCaller;
  refId: string | null; // assessment id or clinic slug
  model: string;
  promptVersion: string | null;
  requestSummary: unknown; // JSON-safe summary of what was sent (no photo bytes)
  responseRaw: unknown | null; // full response.content (tool_use input, thinking summaries)
  stopReason: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheReadTokens: number | null;
  cacheCreationTokens: number | null;
  durationMs: number;
  status: "ok" | "error";
  error: string | null;
}

export interface AiTraceRow extends AiTraceRecord {
  id: number;
  created_at: number;
}

// Never let tracing break the product path. Fire-and-forget: callers may
// invoke this without awaiting; failures only log.
export function recordAiTrace(t: AiTraceRecord): void {
  query(
    `INSERT INTO ai_traces
      (created_at, caller, ref_id, model, prompt_version, request_summary,
       response_raw, stop_reason, input_tokens, output_tokens,
       cache_read_tokens, cache_creation_tokens, duration_ms, status, error)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
    [
      Date.now(),
      t.caller,
      t.refId,
      t.model,
      t.promptVersion,
      JSON.stringify(t.requestSummary ?? null),
      t.responseRaw == null ? null : JSON.stringify(t.responseRaw),
      t.stopReason,
      t.inputTokens,
      t.outputTokens,
      t.cacheReadTokens,
      t.cacheCreationTokens,
      t.durationMs,
      t.status,
      t.error,
    ],
  ).catch((e) => console.error("ai-trace: failed to record", e));
}

interface RawTraceRow {
  id: number;
  created_at: number;
  caller: string;
  ref_id: string | null;
  model: string;
  prompt_version: string | null;
  request_summary: string;
  response_raw: string | null;
  stop_reason: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  cache_read_tokens: number | null;
  cache_creation_tokens: number | null;
  duration_ms: number;
  status: string;
  error: string | null;
}

export async function listAiTraces(limit = 100): Promise<AiTraceRow[]> {
  const raws = await query<RawTraceRow>(
    `SELECT * FROM ai_traces ORDER BY created_at DESC LIMIT $1`,
    [limit],
  );
  return raws.map((r) => ({
    id: r.id,
    created_at: r.created_at,
    caller: r.caller as AiCaller,
    refId: r.ref_id,
    model: r.model,
    promptVersion: r.prompt_version,
    requestSummary: JSON.parse(r.request_summary),
    responseRaw: r.response_raw ? JSON.parse(r.response_raw) : null,
    stopReason: r.stop_reason,
    inputTokens: r.input_tokens,
    outputTokens: r.output_tokens,
    cacheReadTokens: r.cache_read_tokens,
    cacheCreationTokens: r.cache_creation_tokens,
    durationMs: r.duration_ms,
    status: r.status as "ok" | "error",
    error: r.error,
  }));
}

// Rough cost estimate in USD; rates for claude-opus-5-5 only (input $4/M,
// output $20/M, cache reads $0.20/M). Other models return null.
export function estimateCostUsd(t: AiTraceRow): number | null {
  if (!t.model.startsWith("claude-opus-5-5")) return null;
  const input = ((t.inputTokens ?? 0) * 4) / 1_000_000;
  const output = ((t.outputTokens ?? 0) * 20) / 1_000_000;
  const cacheRead = ((t.cacheReadTokens ?? 0) * 0.2) / 1_000_000;
  const cacheWrite = ((t.cacheCreationTokens ?? 0) * 5) / 1_000_000;
  return input + output + cacheRead + cacheWrite;
}
