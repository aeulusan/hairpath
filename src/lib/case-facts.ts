import Anthropic from "@anthropic-ai/sdk";
import seedData from "@/config/seed-clinics.json";
import { recordAiTrace } from "./ai-trace";
import { groupStories, type Story } from "./case-stories";
import { query } from "./data";

// Similar-cases phase 1: structured facts extracted from public patient-posted
// threads (reddit/forum sources), matched to a patient's assessment by clinical
// attributes — never by image similarity (face embeddings are biometric
// identifiers; attribute matching is explainable and avoids that entirely).
// Facts come only from what a thread's title/excerpt states; the model is
// instructed to return null rather than guess.

const DEFAULT_MODEL = "claude-opus-5-5";
// v2 added price extraction (amount, currency, all-inclusive flag) — the raw
// material for the "what patients actually paid" data study.
// v3 tells the model which clinic each thread is filed under and asks whether
// the procedure was actually done there. Search hits get filed under a clinic
// a thread merely mentions ("Dr X is on my list"), or under the wrong one of
// two surgeons who share a surname; those are not that clinic's cases.
const PROMPT_VERSION = "v3";
const BATCH_SIZE = 40;

export interface CaseFact {
  source_id: number;
  clinic_id: number;
  is_case: boolean;
  grafts: number | null;
  norwood: number | null; // 1-7
  followup_months: number | null;
  technique: string | null;
  price_amount: number | null;
  price_currency: string | null; // ISO 4217, as stated — never converted
  price_all_inclusive: boolean | null;
}

export interface MatchedCase extends CaseFact {
  title: string;
  url: string;
  author: string | null;
  kind: string;
  clinic_name: string;
  clinic_slug: string;
}

const SYSTEM_PROMPT = `You classify hair-transplant forum/reddit threads from their title and excerpt only.

A thread "is a case" only when it appears to be a patient documenting their own procedure or results (result threads, recovery timelines, before/after posts). Questions, clinic marketing, news, and third-party discussion are not cases.

Each thread is filed under one clinic, given on its "clinic:" line. atClinic says whether the author's own procedure was performed at that clinic:
- true only when the title or excerpt shows it: the clinic, or a surgeon named on the clinic line, is given as where the author had the procedure.
- false when the text names a different clinic or surgeon for the procedure, or mentions this clinic only in passing: a comparison, a consultation, a quote the author did not take, another commenter's remark.
- false when the text does not show where the procedure was done.
A shared surname or a similar-sounding brand is not the same clinic: judge by the full names on the clinic line.

Extract only facts explicitly stated in the given text:
- grafts: the graft count if stated (a range becomes its midpoint, rounded).
- norwood: the Norwood stage 1-7 if stated.
- followupMonths: how many months after surgery the thread reports, if stated.
- technique: FUE, DHI, FUT or similar, if stated.
- price: the total amount the author states they paid (or were quoted and accepted) for their own procedure, with its currency as an ISO code (EUR, USD, GBP, TRY, ...). A stated range becomes its midpoint. Only totals: never compute one from a per-graft rate, never convert currencies, and ignore prices in ads, price lists, or prices other people paid.
- priceAllInclusive: true if the author describes the price as a package including extras like hotel or transfers, false if they state it covered surgery only, null if unstated.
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
            atClinic: { type: "boolean" },
            grafts: { type: ["integer", "null"] },
            norwood: { type: ["integer", "null"] },
            followupMonths: { type: ["integer", "null"] },
            technique: { type: ["string", "null"] },
            price: { type: ["number", "null"] },
            priceCurrency: { type: ["string", "null"] },
            priceAllInclusive: { type: ["boolean", "null"] },
          },
          required: [
            "sourceId",
            "isCase",
            "atClinic",
            "grafts",
            "norwood",
            "followupMonths",
            "technique",
            "price",
            "priceCurrency",
            "priceAllInclusive",
          ],
        },
      },
    },
    required: ["cases"],
  },
};

interface PendingSource {
  id: number;
  clinic_id: number;
  clinic_name: string;
  clinic_slug: string;
  title: string;
  raw_excerpt: string | null;
}

// Other names a clinic goes by (its surgeons, mostly), shown to the model so
// "Dr. Levent Acar" counts as Cosmedica and a different Dr. Erdogan does not
// count as ASMED.
const aliasesBySlug = new Map(
  seedData.clinics.map((c) => [c.slug, "aliases" in c ? (c.aliases as string[]) : []]),
);

function clinicLine(s: PendingSource): string {
  const aliases = (aliasesBySlug.get(s.clinic_slug) ?? []).filter((a) => a !== s.clinic_name);
  return aliases.length > 0
    ? `${s.clinic_name} (also: ${[...new Set(aliases)].join(", ")})`
    : s.clinic_name;
}

/** Extract case facts for reddit/forum sources that have none yet, or whose
 * facts came from an older prompt version (they re-extract to pick up the
 * fields that version didn't ask for). */
export async function extractCaseFacts(
  maxSources = 120,
): Promise<{ examined: number; cases: number; errors: string[] }> {
  const out = { examined: 0, cases: 0, errors: [] as string[] };
  if (!process.env.ANTHROPIC_API_KEY) return out;

  const pending = await query<PendingSource>(
    `SELECT s.id, s.clinic_id, c.name AS clinic_name, c.slug AS clinic_slug, s.title, s.raw_excerpt
     FROM clinic_sources s
     JOIN clinics c ON c.id = s.clinic_id
     LEFT JOIN case_facts f ON f.source_id = s.id
     WHERE (f.source_id IS NULL OR f.prompt_version <> $1)
       AND s.status = 'active' AND s.kind IN ('reddit', 'forum')
     ORDER BY s.id LIMIT $2`,
    [PROMPT_VERSION, maxSources],
  );
  if (pending.length === 0) return out;

  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  const client = new Anthropic();

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE);
    const byId = new Map(batch.map((s) => [s.id, s]));
    const threadBlock = batch
      .map(
        (s) =>
          `[thread ${s.id}]\nclinic: ${clinicLine(s)}\ntitle: ${s.title}\nexcerpt: ${(s.raw_excerpt ?? "(none)").slice(0, 400)}`,
      )
      .join("\n\n");
    const startedAt = Date.now();
    try {
      const request = () =>
        client.messages.create({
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
      const findToolUse = (r: Anthropic.Message) =>
        r.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
      // The tool can't be forced on this model, and now and then a turn ends
      // without calling it. One retry clears nearly all of those.
      let response = await request();
      if (!findToolUse(response) && response.stop_reason === "end_turn") {
        response = await request();
      }
      const toolUse = findToolUse(response);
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
        // is_case means "a patient case at the clinic it is filed under".
        const isCase = c.isCase && c.atClinic === true;
        await query(
          `INSERT INTO case_facts
            (source_id, clinic_id, is_case, grafts, norwood, followup_months, technique, extracted_at, prompt_version,
             price_amount, price_currency, price_all_inclusive)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (source_id) DO UPDATE SET is_case=excluded.is_case,
             grafts=excluded.grafts, norwood=excluded.norwood,
             followup_months=excluded.followup_months, technique=excluded.technique,
             extracted_at=excluded.extracted_at, prompt_version=excluded.prompt_version,
             price_amount=excluded.price_amount, price_currency=excluded.price_currency,
             price_all_inclusive=excluded.price_all_inclusive`,
          [
            src.id,
            src.clinic_id,
            isCase ? 1 : 0,
            clampInt(c.grafts, 200, 10000),
            clampInt(c.norwood, 1, 7),
            clampInt(c.followupMonths, 0, 60),
            c.technique ? String(c.technique).slice(0, 20) : null,
            Date.now(),
            PROMPT_VERSION,
            // Wide clamp: totals span ~€1,500 packages to lira six figures.
            clampInt(c.price, 100, 5_000_000),
            /^[A-Z]{3}$/.test(c.priceCurrency ?? "") ? c.priceCurrency : null,
            c.priceAllInclusive == null ? null : c.priceAllInclusive ? 1 : 0,
          ],
        );
        out.examined++;
        if (isCase) out.cases++;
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
  atClinic: boolean;
  grafts: number | null;
  norwood: number | null;
  followupMonths: number | null;
  technique: string | null;
  price: number | null;
  priceCurrency: string | null;
  priceAllInclusive: boolean | null;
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
export async function clinicCaseSummary(clinicId: number): Promise<ClinicCaseSummary | null> {
  // Stories, not threads: a patient who posted three updates is one case.
  const rows = groupStories(
    await query<{
      source_id: number;
      clinic_id: number;
      url: string;
      title: string;
      grafts: number | null;
      followup_months: number | null;
      technique: string | null;
    }>(
      `SELECT f.source_id, f.clinic_id, s.url, s.title, f.grafts, f.followup_months, f.technique
       FROM case_facts f
       JOIN clinic_sources s ON s.id = f.source_id AND s.status = 'active'
       WHERE f.clinic_id = $1 AND f.is_case = 1
       ORDER BY f.followup_months DESC NULLS LAST, f.grafts DESC NULLS LAST, f.source_id`,
      [clinicId],
    ),
  );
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

export interface ClinicCaseLink {
  source_id: number;
  clinic_id: number;
  title: string;
  url: string;
  author: string | null;
  kind: string;
  published_at: string | null;
  grafts: number | null;
  followup_months: number | null;
  technique: string | null;
}

/** Patient-documented cases for one clinic, most-documented first. Each is a
 * story: its lead thread plus any other threads by the same patient. */
export async function listClinicCases(
  clinicId: number,
  limit = 15,
): Promise<Story<ClinicCaseLink>[]> {
  const rows = await query<ClinicCaseLink>(
    `SELECT f.source_id, f.clinic_id, s.title, s.url, s.author, s.kind, s.published_at,
            f.grafts, f.followup_months, f.technique
     FROM case_facts f
     JOIN clinic_sources s ON s.id = f.source_id AND s.status = 'active'
     WHERE f.clinic_id = $1 AND f.is_case = 1
     ORDER BY f.followup_months DESC NULLS LAST, f.grafts DESC NULLS LAST, s.published_at DESC NULLS LAST`,
    [clinicId],
  );
  return groupStories(rows).slice(0, limit);
}

export interface DirectoryCase {
  source_id: number;
  title: string;
  url: string;
  kind: string;
  published_at: string | null;
  grafts: number | null;
  norwood: number | null;
  followup_months: number | null;
  technique: string | null;
  price_amount: number | null;
  price_currency: string | null;
  clinic_id: number;
  clinic_name: string;
  clinic_slug: string;
  clinic_country: string | null;
  // sqlite returns 0/1, postgres may return boolean — truthy-check it.
  founder_affiliated: number | boolean;
}

/** Every documented patient case, for the public /cases directory — one entry
 * per story, with the other threads that tell it attached. */
export async function listCaseStories(): Promise<Story<DirectoryCase>[]> {
  const rows = await query<DirectoryCase>(
    `SELECT f.source_id, s.title, s.url, s.kind, s.published_at,
            f.grafts, f.norwood, f.followup_months, f.technique,
            f.price_amount, f.price_currency,
            c.id AS clinic_id, c.name AS clinic_name, c.slug AS clinic_slug,
            c.country AS clinic_country, c.founder_affiliated
     FROM case_facts f
     JOIN clinic_sources s ON s.id = f.source_id AND s.status = 'active'
     JOIN clinics c ON c.id = f.clinic_id
     WHERE f.is_case = 1
     ORDER BY f.followup_months DESC NULLS LAST, f.grafts DESC NULLS LAST,
              s.published_at DESC NULLS LAST`,
  );
  return groupStories(rows);
}

/**
 * Attribute match: graft estimate within ±35% of the case's count, with a
 * Norwood-agreement and follow-up-length bonus. Returns best-first.
 */
export async function matchCases(params: {
  graftRange: { min: number; max: number } | null;
  norwoodText: string | null;
  limit?: number;
}): Promise<MatchedCase[]> {
  const { graftRange, norwoodText } = params;
  const norwoods = parseNorwoodNumerals(norwoodText);
  if (!graftRange && norwoods.length === 0) return [];

  // Grouped into stories first, so one patient's several threads can't fill
  // two of the slots.
  const rows = groupStories(
    await query<Omit<MatchedCase, "is_case"> & { is_case: number }>(
      `SELECT f.source_id, f.clinic_id, f.is_case, f.grafts, f.norwood,
              f.followup_months, f.technique, f.price_amount, f.price_currency,
              f.price_all_inclusive,
              s.title, s.url, s.author, s.kind,
              c.name AS clinic_name, c.slug AS clinic_slug
       FROM case_facts f
       JOIN clinic_sources s ON s.id = f.source_id AND s.status = 'active'
       JOIN clinics c ON c.id = f.clinic_id
       WHERE f.is_case = 1
       ORDER BY f.followup_months DESC NULLS LAST, f.grafts DESC NULLS LAST, f.source_id`,
    ),
  ).filter((r) => r.grafts != null || r.norwood != null);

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
