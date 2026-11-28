import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type {
  AiResult,
  AiStatus,
  AssessmentRow,
  Intake,
  LeadStatus,
  StoredPhoto,
} from "./types";

// MVP persistence: SQLite on disk. Swap for Postgres (Supabase/Neon) before
// multi-instance deployment — the DAO surface below is the only thing to port.

// Lazy singleton: opening at module scope makes Next's parallel build workers
// contend for the file (SQLITE_BUSY during page-data collection).
let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const dataDir = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new Database(path.join(dataDir, "app.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.exec(`
  CREATE TABLE IF NOT EXISTS assessments (
    id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    intake TEXT NOT NULL,
    photos TEXT NOT NULL,
    consent_clinic_sharing INTEGER NOT NULL DEFAULT 0,
    consent_at INTEGER NOT NULL,
    ai_status TEXT NOT NULL DEFAULT 'pending',
    ai_result TEXT,
    ai_error TEXT,
    status TEXT NOT NULL DEFAULT 'new'
  );
  CREATE INDEX IF NOT EXISTS idx_assessments_created ON assessments(created_at DESC);
`);
  _db = db;
  return db;
}

interface RawRow {
  id: string;
  created_at: number;
  name: string;
  email: string;
  phone: string;
  country: string;
  intake: string;
  photos: string;
  consent_clinic_sharing: number;
  consent_at: number;
  ai_status: string;
  ai_result: string | null;
  ai_error: string | null;
  status: string;
}

function toRow(raw: RawRow): AssessmentRow {
  return {
    ...raw,
    intake: JSON.parse(raw.intake) as Intake,
    photos: JSON.parse(raw.photos) as StoredPhoto[],
    consent_clinic_sharing: raw.consent_clinic_sharing === 1,
    ai_status: raw.ai_status as AiStatus,
    ai_result: raw.ai_result ? (JSON.parse(raw.ai_result) as AiResult) : null,
    status: raw.status as LeadStatus,
  };
}

export function insertAssessment(params: {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  intake: Intake;
  photos: StoredPhoto[];
  consentClinicSharing: boolean;
}): void {
  getDb().prepare(
    `INSERT INTO assessments
      (id, created_at, name, email, phone, country, intake, photos,
       consent_clinic_sharing, consent_at, ai_status, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'new')`,
  ).run(
    params.id,
    Date.now(),
    params.name,
    params.email,
    params.phone,
    params.country,
    JSON.stringify(params.intake),
    JSON.stringify(params.photos),
    params.consentClinicSharing ? 1 : 0,
    Date.now(),
  );
}

export function updateAiResult(
  id: string,
  aiStatus: AiStatus,
  result: AiResult | null,
  error: string | null,
): void {
  getDb().prepare(
    `UPDATE assessments SET ai_status = ?, ai_result = ?, ai_error = ? WHERE id = ?`,
  ).run(aiStatus, result ? JSON.stringify(result) : null, error, id);
}

export function getAssessment(id: string): AssessmentRow | null {
  const raw = getDb()
    .prepare(`SELECT * FROM assessments WHERE id = ?`)
    .get(id) as RawRow | undefined;
  return raw ? toRow(raw) : null;
}

export function listAssessments(limit = 200): AssessmentRow[] {
  const raws = getDb()
    .prepare(`SELECT * FROM assessments ORDER BY created_at DESC LIMIT ?`)
    .all(limit) as RawRow[];
  return raws.map(toRow);
}

export function updateLeadStatus(id: string, status: LeadStatus): void {
  getDb().prepare(`UPDATE assessments SET status = ? WHERE id = ?`).run(status, id);
}
