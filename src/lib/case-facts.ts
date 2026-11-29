import Anthropic from "@anthropic-ai/sdk";
import { recordAiTrace } from "./ai-trace";
import { getDb } from "./db";

// Similar-cases phase 1: structured facts extracted from public patient-posted
// threads (reddit/forum sources), matched to a patient's assessment by clinical
// attributes — never by image similarity (face embeddings are biometric
// identifiers; attribute matching is explainable and avoids that entirely).
// Facts come only from what a thread's title/excerpt states; the model is
// instructed to return null rather than guess.

const DEFAULT_MODEL = "claude-opus-5-5";
const PROMPT_VERSION = "v1";
const BATCH_SIZE = 40;

export interface CaseFact {
  source_id: number;
  clinic_id: number;
  is_case: boolean;
  grafts: number | null;
  norwood: number | null; // 1-7
  followup_months: number | null;
  technique: string | null;
}

export interface MatchedCase extends CaseFact {
  title: string;
  url: string;
  author: string | null;
  kind: string;
  clinic_name: string;
  clinic_slug: string;
}

let ensured = false;
function db() {
  const d = getDb();
  if (!ensured) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS case_facts (
        source_id INTEGER PRIMARY KEY REFERENCES clinic_sources(id),
        clinic_id INTEGER NOT NULL REFERENCES clinics(id),
        is_case INTEGER NOT NULL,
        grafts INTEGER,
        norwood INTEGER,
        followup_months INTEGER,
        technique TEXT,
        extracted_at INTEGER NOT NULL,
        prompt_version TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_case_facts_case ON case_facts(is_case, grafts);
    `);
    ensured = true;
  }
  return d;
}

const SYSTEM_PROMPT = `You classify hair-transplant forum/reddit threads from their title and excerpt only.

A thread "is a case" only when it appears to be a patient documenting their own procedure or results (result threads, recovery timelines, before/after posts). Questions, clinic marketing, news, and third-party discussion are not cases.

Extract only facts explicitly stated in the given text:
- grafts: the graft count if stated (a range becomes its midpoint, rounded).
- norwood: the Norwood stage 1-7 if stated.
- followupMonths: how many months after surgery the thread reports, if stated.
- technique: FUE, DHI, FUT or similar, if stated.
Use null for anything not stated. Never infer or guess numbers. Report via the report_cases tool, one entry per input thread, in the same order.`;

const EXTRACT_TOOL: Anthropic.Tool = {
  name: "report_cases",
  description: "Report the classification for every input thread.",
  strict: true,
  input_schema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {
      cases: {
        type: "array",
        description: "One entry per input thread, same order.",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            sourceId: { type: "integer" },
            isCase: { type: "boolean" },
            grafts: { type: ["integer", "null"] },
            norwood: { type: ["integer", "null"] },
            followupMonths: { type: ["integer", "null"] },
            technique: { type: ["string", "null"] },
          },
          required: ["sourceId", "isCase", "grafts", "norwood", "followupMonths", "technique"],
        },
      },
    },
    required: ["cases"],
  },
};

interface PendingSource {
  id: number;
  clinic_id: number;
  title: string;
  raw_excerpt: string | null;
}

/** Extract case facts for reddit/forum sources that have none yet. */
export async function extractCaseFacts(
  maxSources = 120,
): Promise<{ examined: number; cases: number; errors: string[] }> {
  const out = { examined: 0, cases: 0, errors: [] as string[] };
  if (!process.env.ANTHROPIC_API_KEY) return out;

  const pending = db()
    .prepare(
      `SELECT s.id, s.clinic_id, s.title, s.raw_excerpt
       FROM clinic_sources s
       LEFT JOIN case_facts f ON f.source_id = s.id
       WHERE f.source_id IS NULL AND s.status = 'active' AND s.kind IN ('reddit', 'forum')
       ORDER BY s.id LIMIT ?`,
    )
    .all(maxSources) as PendingSource[];
  if (pending.length === 0) return out;

  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  const client = new Anthropic();
  const insert = db().prepare(
    `INSERT OR REPLACE INTO case_facts
      (source_id, clinic_id, is_case, grafts, norwood, followup_months, technique, extracted_at, prompt_version)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE);
    const byId = new Map(batch.map((s) => [s.id, s]));
    const threadBlock = batch
      .map(
        (s) =>
          `[thread ${s.id}]\ntitle: ${s.title}\nexcerpt: ${(s.raw_excerpt ?? "(none)").slice(0, 400)}`,
      )
      .join("\n\n");
    const startedAt = Date.now();
    try {
      const response = await client.messages.create({
        model,
        max_tokens: 16000,
        system: SYSTEM_PROMPT,
        tools: [EXTRACT_TOOL],
        tool_choice: { type: "auto" },
        messages: [
          {
            role: "user",
            content: `Classify these ${batch.length} threads via report_cases:\n\n${threadBlock}`,
          },
        ],
      });
      const toolUse = response.content.find(
        (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
      );
      const cases = (toolUse?.input as { cases?: CaseFactInput[] } | undefined)?.cases;
      const batchError =
        response.stop_reason === "max_tokens"
          ? "output truncated at max_tokens"
          : !Array.isArray(cases)
            ? "no structured output"
            : null;
      recordAiTrace({
        caller: "case_extraction",
        refId: null,
        model,
        promptVersion: PROMPT_VERSION,
        requestSummary: { threads: batch.length, firstSourceId: batch[0].id },
        responseRaw: response.content,
        stopReason: response.stop_reason,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        cacheReadTokens: response.usage.cache_read_input_tokens,
        cacheCreationTokens: response.usage.cache_creation_input_tokens,
        durationMs: Date.now() - startedAt,
        status: batchError ? "error" : "ok",
        error: batchError,
      });
      if (batchError || !cases) {
        out.errors.push(batchError ?? "no cases");
        continue;
      }
      for (const c of cases) {
        const src = byId.get(c.sourceId);
        if (!src) continue; // hallucinated id — drop
        insert.run(
          src.id,
          src.clinic_id,
          c.isCase ? 1 : 0,
          clampInt(c.grafts, 200, 10000),
          clampInt(c.norwood, 1, 7),
          clampInt(c.followupMonths, 0, 60),
          c.technique ? String(c.technique).slice(0, 20) : null,
          Date.now(),
          PROMPT_VERSION,
        );
        out.examined++;
        if (c.isCase) out.cases++;
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      out.errors.push(message);
      recordAiTrace({
        caller: "case_extraction",
        refId: null,
        model,
        promptVersion: PROMPT_VERSION,
        requestSummary: { threads: batch.length, firstSourceId: batch[0].id },
        responseRaw: null,
        stopReason: null,
        inputTokens: null,
        outputTokens: null,
        cacheReadTokens: null,
        cacheCreationTokens: null,
        durationMs: Date.now() - startedAt,
        status: "error",
        error: message,
      });
    }
  }
  return out;
}

interface CaseFactInput {
  sourceId: number;
  isCase: boolean;
  grafts: number | null;
  norwood: number | null;
  followupMonths: number | null;
  technique: string | null;
}

function clampInt(v: number | null | undefined, min: number, max: number): number | null {
  if (v == null || !Number.isFinite(v)) return null;
  const n = Math.round(v);
  return n >= min && n <= max ? n : null;
}

/** "Norwood II–III vertex" → [2, 3]; Ludwig/unknown → []. */
export function parseNorwoodNumerals(text: string | null | undefined): number[] {
  if (!text || !/norwood/i.test(text)) return [];
  const roman: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7 };
  const out: number[] = [];
  for (const m of text.matchAll(/\b(vii|vi|iv|v|iii|ii|i|[1-7])\b/gi)) {
    const token = m[1].toLowerCase();
    out.push(roman[token] ?? Number(token));
  }
  return out.filter((n) => n >= 1 && n <= 7);
}

export interface ClinicCaseSummary {
  caseCount: number;
  graftMin: number | null;
  graftMax: number | null;
  graftMedian: number | null;
  techniques: string[];
  longestFollowupMonths: number | null;
}

// Below this many documented cases, aggregates are suppressed: one outlier
// thread must not masquerade as a clinic statistic.
const MIN_CASES_FOR_SUMMARY = 5;

/**
 * Aggregates over documented public patient cases for one clinic. Statements
 * about OUR corpus ("cases we collected report…"), never about the clinic —
 * the UI pairs this with a selection-bias disclosure.
 */
export function clinicCaseSummary(clinicId: number): ClinicCaseSummary | null {
  const rows = db()
    .prepare(
      `SELECT f.grafts, f.followup_months, f.technique
       FROM case_facts f
       JOIN clinic_sources s ON s.id = f.source_id AND s.status = 'active'
       WHERE f.clinic_id = ? AND f.is_case = 1`,
    )
    .all(clinicId) as { grafts: number | null; followup_months: number | null; technique: string | null }[];
  if (rows.length < MIN_CASES_FOR_SUMMARY) return null;

  const grafts = rows
    .map((r) => r.grafts)
    .filter((g): g is number => g != null)
    .sort((a, b) => a - b);
  const followups = rows
    .map((r) => r.followup_months)
    .filter((m): m is number => m != null && m > 0);
  return {
    caseCount: rows.length,
    graftMin: grafts[0] ?? null,
    graftMax: grafts[grafts.length - 1] ?? null,
    graftMedian: grafts.length >= 3 ? grafts[Math.floor(grafts.length / 2)] : null,
    techniques: [...new Set(rows.map((r) => r.technique).filter((t): t is string => !!t))].sort(),
    longestFollowupMonths: followups.length > 0 ? Math.max(...followups) : null,
  };
}

/**
 * Attribute match: graft estimate within ±35% of the case's count, with a
 * Norwood-agreement and follow-up-length bonus. Returns best-first.
 */
export function matchCases(params: {
  graftRange: { min: number; max: number } | null;
  norwoodText: string | null;
  limit?: number;
}): MatchedCase[] {
  const { graftRange, norwoodText } = params;
  const norwoods = parseNorwoodNumerals(norwoodText);
  if (!graftRange && norwoods.length === 0) return [];

  const rows = db()
    .prepare(
      `SELECT f.source_id, f.clinic_id, f.is_case, f.grafts, f.norwood,
              f.followup_months, f.technique,
              s.title, s.url, s.author, s.kind,
              c.name AS clinic_name, c.slug AS clinic_slug
       FROM case_facts f
       JOIN clinic_sources s ON s.id = f.source_id AND s.status = 'active'
       JOIN clinics c ON c.id = f.clinic_id
       WHERE f.is_case = 1 AND (f.grafts IS NOT NULL OR f.norwood IS NOT NULL)`,
    )
    .all() as (Omit<MatchedCase, "is_case"> & { is_case: number })[];

  const mid = graftRange ? (graftRange.min + graftRange.max) / 2 : null;
  const scored = rows
    .map((r) => {
      let score = 0;
      if (mid != null && r.grafts != null) {
        const rel = Math.abs(r.grafts - mid) / mid;
        if (rel <= 0.35) score += 3 * (1 - rel); // closer = better
        else return null; // grafts stated but far off — not a comparable
      }
      if (norwoods.length > 0 && r.norwood != null) {
        const d = Math.min(...norwoods.map((n) => Math.abs(n - r.norwood!)));
        if (d === 0) score += 2;
        else if (d === 1) score += 1;
        else if (mid == null || r.grafts == null) return null;
      }
      if (score === 0) return null;
      if (r.followup_months != null) score += Math.min(r.followup_months, 12) / 24;
      return { ...r, is_case: true, score };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => b.score - a.score);

  // At most 2 cases per clinic, so one clinic can't dominate the list.
  const perClinic = new Map<number, number>();
  const picked: MatchedCase[] = [];
  for (const r of scored) {
    const used = perClinic.get(r.clinic_id) ?? 0;
    if (used >= 2) continue;
    perClinic.set(r.clinic_id, used + 1);
    picked.push(r);
    if (picked.length >= (params.limit ?? 5)) break;
  }
  return picked;
}
