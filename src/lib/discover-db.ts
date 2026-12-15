import seedData from "@/config/seed-clinics.json";
import { query } from "./data";

// Discover: clinics, their public-discussion sources, monthly mention counts,
// and generated research profiles. Profiles are drafts until a human approves.
// All SQL goes through the dual-driver adapter in data.ts.

export type VerificationStatus = "none" | "in_progress" | "verified_partner";
export type SourceKind = "youtube" | "news" | "reddit" | "forum" | "article" | "manual";
export type ReviewStatus = "draft" | "approved";

// Who performs the surgery, as stated by the clinic itself (never our
// judgment): displayed with an "as stated by the clinic" qualifier, with
// care_model_source recording where/when the claim was read.
export type CareModel =
  | "surgeon_performed"
  | "surgeon_led_team"
  | "technician_performed"
  | "unstated";

export type ClinicSocials = Partial<
  Record<"instagram" | "youtube" | "facebook" | "tiktok" | "x", string>
>;

export interface Clinic {
  id: number;
  slug: string;
  name: string;
  city: string | null;
  country: string | null;
  verification_status: VerificationStatus;
  partner: boolean;
  founder_affiliated: boolean;
  website: string | null;
  contact_email: string | null; // public business contact, for introductions
  socials: ClinicSocials; // only profiles the clinic's own site links to
  address: string | null; // as published by the clinic
  founded_year: number | null;
  techniques: string[]; // e.g. ["FUE", "DHI"] — factual, from the clinic's site
  languages: string[];
  care_model: CareModel;
  care_model_source: string | null; // e.g. "clinic website, Nov 2026"
}

export interface ClinicSource {
  id: number;
  clinic_id: number;
  kind: SourceKind;
  url: string;
  title: string;
  author: string | null;
  published_at: string | null; // ISO date
  fetched_at: number;
  raw_excerpt: string | null;
  // "unmatched": a forum/Reddit thread a search returned for this clinic that
  // never names it (see clinic-match.ts). Kept, not deleted, so the URL stays
  // known and a later ingest run doesn't add it back.
  status: "active" | "removed" | "unmatched";
}

export interface ProfileTheme {
  name: string;
  synthesis: string;
  quotes: { text: string; sourceId: number }[];
  sourceCount: number;
}

export interface ClinicProfile {
  clinic_id: number;
  themes: ProfileTheme[];
  overall: string;
  confidence: "low" | "medium" | "high";
  generated_at: number;
  model: string;
  prompt_version: string;
  review_status: ReviewStatus;
  is_demo: boolean;
}

interface RawClinic {
  id: number;
  slug: string;
  name: string;
  city: string | null;
  country: string | null;
  verification_status: string;
  partner: number;
  founder_affiliated: number;
  website: string | null;
  contact_email: string | null;
  socials: string | null;
  address: string | null;
  founded_year: number | null;
  techniques: string | null;
  languages: string | null;
  care_model: string | null;
  care_model_source: string | null;
}

function parseList(json: string | null): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

function parseSocials(json: string | null): ClinicSocials {
  if (!json) return {};
  try {
    const v = JSON.parse(json);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as ClinicSocials) : {};
  } catch {
    return {};
  }
}

function toClinic(r: RawClinic): Clinic {
  return {
    ...r,
    verification_status: r.verification_status as VerificationStatus,
    partner: r.partner === 1,
    founder_affiliated: r.founder_affiliated === 1,
    techniques: parseList(r.techniques),
    languages: parseList(r.languages),
    care_model: (r.care_model as CareModel) || "unstated",
    socials: parseSocials(r.socials),
  };
}

export async function seedClinics(): Promise<void> {
  for (const c of seedData.clinics) {
    const extra = c as Partial<{
      website: string;
      contactEmail: string;
      socials: ClinicSocials;
      address: string;
      foundedYear: number;
      techniques: string[];
      languages: string[];
      careModel: CareModel;
      careModelSource: string;
    }>;
    await query(
      `INSERT INTO clinics (slug, name, city, country, founder_affiliated, website, contact_email,
         socials, address, founded_year, techniques, languages, care_model, care_model_source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (slug) DO UPDATE SET name=excluded.name, city=excluded.city,
         country=excluded.country, founder_affiliated=excluded.founder_affiliated,
         website=excluded.website, contact_email=excluded.contact_email,
         socials=excluded.socials, address=excluded.address,
         founded_year=excluded.founded_year,
         techniques=excluded.techniques, languages=excluded.languages,
         care_model=excluded.care_model, care_model_source=excluded.care_model_source`,
      [
        c.slug,
        c.name,
        c.city ?? null,
        c.country ?? null,
        "founderAffiliated" in c && c.founderAffiliated ? 1 : 0,
        extra.website ?? null,
        extra.contactEmail ?? null,
        extra.socials && Object.keys(extra.socials).length ? JSON.stringify(extra.socials) : null,
        extra.address ?? null,
        extra.foundedYear ?? null,
        extra.techniques?.length ? JSON.stringify(extra.techniques) : null,
        extra.languages?.length ? JSON.stringify(extra.languages) : null,
        extra.careModel ?? "unstated",
        extra.careModelSource ?? null,
      ],
    );
  }
}

export async function listClinics(): Promise<Clinic[]> {
  return (await query<RawClinic>(`SELECT * FROM clinics ORDER BY name`)).map(toClinic);
}

export async function getClinicBySlug(slug: string): Promise<Clinic | null> {
  const rows = await query<RawClinic>(`SELECT * FROM clinics WHERE slug = $1`, [slug]);
  return rows[0] ? toClinic(rows[0]) : null;
}

export async function upsertSource(s: {
  clinicId: number;
  kind: SourceKind;
  url: string;
  title: string;
  author?: string | null;
  publishedAt?: string | null;
  rawExcerpt?: string | null;
}): Promise<number | null> {
  const inserted = await query<{ id: number }>(
    `INSERT INTO clinic_sources (clinic_id, kind, url, title, author, published_at, fetched_at, raw_excerpt)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (clinic_id, url) DO NOTHING
     RETURNING id`,
    [
      s.clinicId,
      s.kind,
      s.url,
      s.title.slice(0, 300),
      s.author ?? null,
      s.publishedAt ?? null,
      Date.now(),
      s.rawExcerpt?.slice(0, 300) ?? null,
    ],
  );
  if (inserted.length === 0) return null; // already known
  const sourceId = inserted[0].id;
  const month = (s.publishedAt ?? new Date().toISOString()).slice(0, 7);
  await query(
    `INSERT INTO clinic_mentions (clinic_id, source_id, month) VALUES ($1, $2, $3)
     ON CONFLICT (clinic_id, source_id) DO NOTHING`,
    [s.clinicId, sourceId, month],
  );
  return sourceId;
}

export async function listSources(clinicId: number): Promise<ClinicSource[]> {
  return query<ClinicSource>(
    `SELECT * FROM clinic_sources WHERE clinic_id = $1 AND status = 'active'
     ORDER BY published_at DESC NULLS LAST, fetched_at DESC LIMIT 100`,
    [clinicId],
  );
}

export async function mentionsByMonth(
  clinicId: number,
  months = 12,
): Promise<{ month: string; count: number }[]> {
  const rows = await query<{ month: string; count: number }>(
    `SELECT m.month, COUNT(*) as count FROM clinic_mentions m
     JOIN clinic_sources s ON s.id = m.source_id AND s.status = 'active'
     WHERE m.clinic_id = $1
     GROUP BY m.month ORDER BY m.month DESC LIMIT $2`,
    [clinicId, months],
  );
  return rows.reverse();
}

export async function mentionCounts(): Promise<
  Map<number, { recent: number; prior: number; total: number }>
> {
  // UTC-safe month keys: local-Date + toISOString shifts the month boundary
  // in non-UTC timezones, silently dropping a month from the window.
  const now = new Date();
  const key = (offset: number) => {
    const months = now.getUTCFullYear() * 12 + now.getUTCMonth() + offset;
    const y = Math.floor(months / 12);
    const m = ((months % 12) + 12) % 12;
    return `${y}-${String(m + 1).padStart(2, "0")}`;
  };
  const recentMonths = [key(0), key(-1)];
  const priorMonths = [key(-2), key(-3)];
  const rows = await query<{ clinic_id: number; month: string; count: number }>(
    `SELECT m.clinic_id, m.month, COUNT(*) as count FROM clinic_mentions m
     JOIN clinic_sources s ON s.id = m.source_id AND s.status = 'active'
     GROUP BY m.clinic_id, m.month`,
  );
  const map = new Map<number, { recent: number; prior: number; total: number }>();
  for (const r of rows) {
    const entry = map.get(r.clinic_id) ?? { recent: 0, prior: 0, total: 0 };
    entry.total += Number(r.count);
    if (recentMonths.includes(r.month)) entry.recent += Number(r.count);
    else if (priorMonths.includes(r.month)) entry.prior += Number(r.count);
    map.set(r.clinic_id, entry);
  }
  return map;
}

export async function saveProfile(
  p: Omit<ClinicProfile, "review_status"> & { review_status?: ReviewStatus },
): Promise<void> {
  await query(
    `INSERT INTO clinic_profiles (clinic_id, themes, overall, confidence, generated_at, model, prompt_version, review_status, is_demo)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (clinic_id) DO UPDATE SET themes=excluded.themes, overall=excluded.overall,
       confidence=excluded.confidence, generated_at=excluded.generated_at, model=excluded.model,
       prompt_version=excluded.prompt_version, review_status='draft', is_demo=excluded.is_demo`,
    [
      p.clinic_id,
      JSON.stringify(p.themes),
      p.overall,
      p.confidence,
      p.generated_at,
      p.model,
      p.prompt_version,
      p.review_status ?? "draft",
      p.is_demo ? 1 : 0,
    ],
  );
}

export async function getProfile(clinicId: number): Promise<ClinicProfile | null> {
  const rows = await query<
    Omit<ClinicProfile, "themes" | "is_demo"> & { themes: string; is_demo: number }
  >(`SELECT * FROM clinic_profiles WHERE clinic_id = $1`, [clinicId]);
  const r = rows[0];
  if (!r) return null;
  return { ...r, themes: JSON.parse(r.themes), is_demo: r.is_demo === 1 };
}

export async function setProfileStatus(clinicId: number, status: ReviewStatus): Promise<void> {
  await query(`UPDATE clinic_profiles SET review_status = $1 WHERE clinic_id = $2`, [
    status,
    clinicId,
  ]);
}
