import { query } from "./data";
import type {
  AiResult,
  AiStatus,
  AssessmentRow,
  Intake,
  LeadStatus,
  StoredPhoto,
} from "./types";

// Assessments DAO. All data access goes through the dual-driver adapter in
// data.ts (Postgres with DATABASE_URL, local SQLite otherwise).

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

export async function insertAssessment(params: {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  intake: Intake;
  photos: StoredPhoto[];
  consentClinicSharing: boolean;
}): Promise<void> {
  await query(
    `INSERT INTO assessments
      (id, created_at, name, email, phone, country, intake, photos,
       consent_clinic_sharing, consent_at, ai_status, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', 'new')`,
    [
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
    ],
  );
}

export async function updateAiResult(
  id: string,
  aiStatus: AiStatus,
  result: AiResult | null,
  error: string | null,
): Promise<void> {
  await query(
    `UPDATE assessments SET ai_status = $1, ai_result = $2, ai_error = $3 WHERE id = $4`,
    [aiStatus, result ? JSON.stringify(result) : null, error, id],
  );
}

export async function getAssessment(id: string): Promise<AssessmentRow | null> {
  const rows = await query<RawRow>(`SELECT * FROM assessments WHERE id = $1`, [id]);
  return rows[0] ? toRow(rows[0]) : null;
}

export async function listAssessments(limit = 200): Promise<AssessmentRow[]> {
  const rows = await query<RawRow>(
    `SELECT * FROM assessments ORDER BY created_at DESC LIMIT $1`,
    [limit],
  );
  return rows.map(toRow);
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  await query(`UPDATE assessments SET status = $1 WHERE id = $2`, [status, id]);
}
