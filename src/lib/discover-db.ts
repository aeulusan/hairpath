import seedData from "@/config/seed-clinics.json";
import { getDb } from "./db";

// Discover: clinics, their public-discussion sources, monthly mention counts,
// and generated research profiles. Profiles are drafts until a human approves.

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
  status: "active" | "removed";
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

let ensured = false;
function db() {
  const d = getDb();
  if (!ensured) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS clinics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        city TEXT,
        country TEXT,
        verification_status TEXT NOT NULL DEFAULT 'none',
        partner INTEGER NOT NULL DEFAULT 0,
        founder_affiliated INTEGER NOT NULL DEFAULT 0,
        website TEXT,
        founded_year INTEGER,
        techniques TEXT,
        languages TEXT,
        care_model TEXT NOT NULL DEFAULT 'unstated',
        care_model_source TEXT
      );
      CREATE TABLE IF NOT EXISTS clinic_sources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        clinic_id INTEGER NOT NULL REFERENCES clinics(id),
        kind TEXT NOT NULL,
        url TEXT NOT NULL,
        title TEXT NOT NULL,
        author TEXT,
        published_at TEXT,
        fetched_at INTEGER NOT NULL,
        raw_excerpt TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        UNIQUE(clinic_id, url)
      );
      CREATE TABLE IF NOT EXISTS clinic_mentions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        clinic_id INTEGER NOT NULL REFERENCES clinics(id),
        source_id INTEGER NOT NULL REFERENCES clinic_sources(id),
        month TEXT NOT NULL,
        UNIQUE(clinic_id, source_id)
      );
      CREATE TABLE IF NOT EXISTS clinic_profiles (
        clinic_id INTEGER PRIMARY KEY REFERENCES clinics(id),
        themes TEXT NOT NULL,
        overall TEXT NOT NULL,
        confidence TEXT NOT NULL,
        generated_at INTEGER NOT NULL,
        model TEXT NOT NULL,
        prompt_version TEXT NOT NULL,
        review_status TEXT NOT NULL DEFAULT 'draft',
        is_demo INTEGER NOT NULL DEFAULT 0
      );
    `);
    // Columns added after the table first shipped (CREATE IF NOT EXISTS
    // doesn't alter existing tables).
    const cols = new Set(
      (d.prepare(`PRAGMA table_info(clinics)`).all() as { name: string }[]).map((r) => r.name),
    );
    const addColumn = (name: string, ddl: string) => {
      if (!cols.has(name)) d.exec(`ALTER TABLE clinics ADD COLUMN ${ddl}`);
    };
    addColumn("founded_year", "founded_year INTEGER");
    addColumn("techniques", "techniques TEXT");
    addColumn("languages", "languages TEXT");
    addColumn("care_model", "care_model TEXT NOT NULL DEFAULT 'unstated'");
    addColumn("care_model_source", "care_model_source TEXT");
    ensured = true;
  }
  return d;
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

function toClinic(r: RawClinic): Clinic {
  return {
    ...r,
    verification_status: r.verification_status as VerificationStatus,
    partner: r.partner === 1,
    founder_affiliated: r.founder_affiliated === 1,
    techniques: parseList(r.techniques),
    languages: parseList(r.languages),
    care_model: (r.care_model as CareModel) || "unstated",
  };
}

export function seedClinics(): void {
  const insert = db().prepare(
    `INSERT INTO clinics (slug, name, city, country, founder_affiliated, website,
       founded_year, techniques, languages, care_model, care_model_source)
     VALUES (@slug, @name, @city, @country, @founderAffiliated, @website,
       @foundedYear, @techniques, @languages, @careModel, @careModelSource)
     ON CONFLICT(slug) DO UPDATE SET name=@name, city=@city, country=@country,
       founder_affiliated=@founderAffiliated, website=@website, founded_year=@foundedYear,
       techniques=@techniques, languages=@languages, care_model=@careModel,
       care_model_source=@careModelSource`,
  );
  for (const c of seedData.clinics) {
    const extra = c as Partial<{
      website: string;
      foundedYear: number;
      techniques: string[];
      languages: string[];
      careModel: CareModel;
      careModelSource: string;
    }>;
    insert.run({
      slug: c.slug,
      name: c.name,
      city: c.city ?? null,
      country: c.country ?? null,
      founderAffiliated: "founderAffiliated" in c && c.founderAffiliated ? 1 : 0,
      website: extra.website ?? null,
      foundedYear: extra.foundedYear ?? null,
      techniques: extra.techniques?.length ? JSON.stringify(extra.techniques) : null,
      languages: extra.languages?.length ? JSON.stringify(extra.languages) : null,
      careModel: extra.careModel ?? "unstated",
      careModelSource: extra.careModelSource ?? null,
    });
  }
}

export function listClinics(): Clinic[] {
  return (db().prepare(`SELECT * FROM clinics ORDER BY name`).all() as RawClinic[]).map(toClinic);
}

export function getClinicBySlug(slug: string): Clinic | null {
  const r = db().prepare(`SELECT * FROM clinics WHERE slug = ?`).get(slug) as RawClinic | undefined;
  return r ? toClinic(r) : null;
}

export function upsertSource(s: {
  clinicId: number;
  kind: SourceKind;
  url: string;
  title: string;
  author?: string | null;
  publishedAt?: string | null;
  rawExcerpt?: string | null;
}): number | null {
  const res = db()
    .prepare(
      `INSERT INTO clinic_sources (clinic_id, kind, url, title, author, published_at, fetched_at, raw_excerpt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(clinic_id, url) DO NOTHING`,
    )
    .run(
      s.clinicId,
      s.kind,
      s.url,
      s.title.slice(0, 300),
      s.author ?? null,
      s.publishedAt ?? null,
      Date.now(),
      s.rawExcerpt?.slice(0, 300) ?? null,
    );
  if (res.changes === 0) return null; // already known
  const sourceId = Number(res.lastInsertRowid);
  const month = (s.publishedAt ?? new Date().toISOString()).slice(0, 7);
  db()
    .prepare(
      `INSERT INTO clinic_mentions (clinic_id, source_id, month) VALUES (?, ?, ?)
       ON CONFLICT(clinic_id, source_id) DO NOTHING`,
    )
    .run(s.clinicId, sourceId, month);
  return sourceId;
}

export function listSources(clinicId: number): ClinicSource[] {
  return db()
    .prepare(
      `SELECT * FROM clinic_sources WHERE clinic_id = ? AND status = 'active'
       ORDER BY published_at DESC NULLS LAST, fetched_at DESC LIMIT 100`,
    )
    .all(clinicId) as ClinicSource[];
}

export function mentionsByMonth(clinicId: number, months = 12): { month: string; count: number }[] {
  const rows = db()
    .prepare(
      `SELECT month, COUNT(*) as count FROM clinic_mentions WHERE clinic_id = ?
       GROUP BY month ORDER BY month DESC LIMIT ?`,
    )
    .all(clinicId, months) as { month: string; count: number }[];
  return rows.reverse();
}

export function mentionCounts(): Map<number, { recent: number; prior: number; total: number }> {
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
  const rows = db()
    .prepare(`SELECT clinic_id, month, COUNT(*) as count FROM clinic_mentions GROUP BY clinic_id, month`)
    .all() as { clinic_id: number; month: string; count: number }[];
  const map = new Map<number, { recent: number; prior: number; total: number }>();
  for (const r of rows) {
    const entry = map.get(r.clinic_id) ?? { recent: 0, prior: 0, total: 0 };
    entry.total += r.count;
    if (recentMonths.includes(r.month)) entry.recent += r.count;
    else if (priorMonths.includes(r.month)) entry.prior += r.count;
    map.set(r.clinic_id, entry);
  }
  return map;
}

export function saveProfile(p: Omit<ClinicProfile, "review_status"> & { review_status?: ReviewStatus }): void {
  db()
    .prepare(
      `INSERT INTO clinic_profiles (clinic_id, themes, overall, confidence, generated_at, model, prompt_version, review_status, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(clinic_id) DO UPDATE SET themes=excluded.themes, overall=excluded.overall,
         confidence=excluded.confidence, generated_at=excluded.generated_at, model=excluded.model,
         prompt_version=excluded.prompt_version, review_status='draft', is_demo=excluded.is_demo`,
    )
    .run(
      p.clinic_id,
      JSON.stringify(p.themes),
      p.overall,
      p.confidence,
      p.generated_at,
      p.model,
      p.prompt_version,
      p.review_status ?? "draft",
      p.is_demo ? 1 : 0,
    );
}

export function getProfile(clinicId: number): ClinicProfile | null {
  const r = db().prepare(`SELECT * FROM clinic_profiles WHERE clinic_id = ?`).get(clinicId) as
    | (Omit<ClinicProfile, "themes" | "is_demo"> & { themes: string; is_demo: number })
    | undefined;
  if (!r) return null;
  return { ...r, themes: JSON.parse(r.themes), is_demo: r.is_demo === 1 };
}

export function setProfileStatus(clinicId: number, status: ReviewStatus): void {
  db().prepare(`UPDATE clinic_profiles SET review_status = ? WHERE clinic_id = ?`).run(status, clinicId);
}
