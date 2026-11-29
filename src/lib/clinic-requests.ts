import { query } from "./data";

// Patient-chosen clinic introductions. The patient picks which clinics may
// see their case; submitting the picker is itself the explicit consent event
// (stronger than the intake checkbox). Forwarding stays manual: requests
// surface in the operator console, and a human sends the case — nothing is
// emailed automatically.

export async function addClinicRequests(
  assessmentId: string,
  clinicIds: number[],
): Promise<number> {
  let added = 0;
  for (const clinicId of clinicIds) {
    const rows = await query<{ id: number }>(
      `INSERT INTO clinic_requests (assessment_id, clinic_id, created_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (assessment_id, clinic_id) DO NOTHING
       RETURNING id`,
      [assessmentId, clinicId, Date.now()],
    );
    added += rows.length;
  }
  // The act of requesting introductions is explicit clinic-sharing consent.
  await query(
    `UPDATE assessments SET consent_clinic_sharing = 1, consent_at = $1 WHERE id = $2`,
    [Date.now(), assessmentId],
  );
  return added;
}

export async function listRequestedClinics(assessmentId: string): Promise<string[]> {
  const rows = await query<{ name: string }>(
    `SELECT c.name FROM clinic_requests r JOIN clinics c ON c.id = r.clinic_id
     WHERE r.assessment_id = $1 ORDER BY r.created_at`,
    [assessmentId],
  );
  return rows.map((r) => r.name);
}

/** All requests, grouped by assessment — for the operator console. */
export async function requestsByAssessment(): Promise<Map<string, string[]>> {
  const rows = await query<{ assessment_id: string; name: string }>(
    `SELECT r.assessment_id, c.name FROM clinic_requests r
     JOIN clinics c ON c.id = r.clinic_id ORDER BY r.created_at`,
  );
  const map = new Map<string, string[]>();
  for (const r of rows) {
    map.set(r.assessment_id, [...(map.get(r.assessment_id) ?? []), r.name]);
  }
  return map;
}
