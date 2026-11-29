import { nanoid } from "nanoid";
import { query } from "./data";
import { getAssessment } from "./db";
import { sendEmail } from "./email";

// Patient-chosen clinic introductions, two-step disclosure:
//   1. Patient picks clinics → each clinic with a known contact email gets an
//      automatic notification containing ONLY an anonymous case summary (age
//      band, stage estimate, graft range — no name, no contact, no photos)
//      and an accept link.
//   2. The clinic opens the link and explicitly accepts → only then does the
//      accept page reveal the patient's contact details and photos.
// Clinics without a contact email stay manual (operator forwards from admin).

export type RequestStatus = "requested" | "notified" | "accepted";

export interface ClinicRequestRow {
  id: number;
  assessment_id: string;
  clinic_id: number;
  created_at: number;
  status: RequestStatus;
  accept_token: string | null;
  notified_at: number | null;
  accepted_at: number | null;
  clinic_name: string;
  contact_email: string | null;
}

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://www.hairpath.io";

/** Anonymous, non-identifying case summary for the first-touch email. */
async function anonymousSummary(assessmentId: string): Promise<string | null> {
  const row = await getAssessment(assessmentId);
  if (!row?.ai_result) return null;
  const r = row.ai_result;
  return [
    `Age band: ${row.intake.ageBand}`,
    `Sex: ${row.intake.sex}`,
    `Estimated stage: ${r.norwood}`,
    r.graftRange ? `Estimated graft range: ${r.graftRange.min}–${r.graftRange.max}` : null,
    `Budget band (USD): ${row.intake.budgetBandUsd}`,
    `Timing: ${row.intake.travelWindow}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function addClinicRequests(
  assessmentId: string,
  clinicIds: number[],
): Promise<{ added: number; notified: number }> {
  let added = 0;
  let notified = 0;
  const summary = await anonymousSummary(assessmentId);

  for (const clinicId of clinicIds) {
    const token = nanoid(32);
    const rows = await query<{ id: number }>(
      `INSERT INTO clinic_requests (assessment_id, clinic_id, created_at, status, accept_token)
       VALUES ($1, $2, $3, 'requested', $4)
       ON CONFLICT (assessment_id, clinic_id) DO NOTHING
       RETURNING id`,
      [assessmentId, clinicId, Date.now(), token],
    );
    if (rows.length === 0) continue; // duplicate request
    added++;

    const clinic = (
      await query<{ name: string; contact_email: string | null }>(
        `SELECT name, contact_email FROM clinics WHERE id = $1`,
        [clinicId],
      )
    )[0];
    if (!clinic?.contact_email || !summary) continue;

    const result = await sendEmail({
      to: clinic.contact_email,
      subject: "A patient requested an introduction to your clinic via HairPath",
      replyTo: "feedback@hairpath.io",
      text: `Hello ${clinic.name},

A patient researching hair transplants on HairPath (hairpath.io) chose your clinic and asked us to introduce their case. Here is the anonymous summary:

${summary}

No personal details or photos are included in this email. To see the full case — the patient's AI-assisted educational assessment, photos, and contact details — accept the introduction here:

${BASE_URL}/intro/${token}

If the case isn't a fit, simply ignore this email; nothing further is shared. HairPath is an independent research and assessment site — the patient selected your clinic themselves, and this introduction is free. Questions or opt-out: reply to this email.

— HairPath
${BASE_URL}`,
    });
    if (result.sent) {
      await query(
        `UPDATE clinic_requests SET status = 'notified', notified_at = $1
         WHERE assessment_id = $2 AND clinic_id = $3`,
        [Date.now(), assessmentId, clinicId],
      );
      notified++;
    }
  }

  // The act of requesting introductions is explicit clinic-sharing consent.
  await query(
    `UPDATE assessments SET consent_clinic_sharing = 1, consent_at = $1 WHERE id = $2`,
    [Date.now(), assessmentId],
  );
  return { added, notified };
}

export async function getRequestByToken(token: string): Promise<ClinicRequestRow | null> {
  if (!token || token.length < 20) return null;
  const rows = await query<ClinicRequestRow>(
    `SELECT r.*, c.name AS clinic_name, c.contact_email
     FROM clinic_requests r JOIN clinics c ON c.id = r.clinic_id
     WHERE r.accept_token = $1`,
    [token],
  );
  return rows[0] ?? null;
}

export async function acceptRequest(token: string): Promise<ClinicRequestRow | null> {
  const row = await getRequestByToken(token);
  if (!row) return null;
  if (row.status !== "accepted") {
    await query(
      `UPDATE clinic_requests SET status = 'accepted', accepted_at = $1 WHERE accept_token = $2`,
      [Date.now(), token],
    );
  }
  return getRequestByToken(token);
}

export async function listRequestedClinics(assessmentId: string): Promise<string[]> {
  const rows = await query<{ name: string }>(
    `SELECT c.name FROM clinic_requests r JOIN clinics c ON c.id = r.clinic_id
     WHERE r.assessment_id = $1 ORDER BY r.created_at`,
    [assessmentId],
  );
  return rows.map((r) => r.name);
}

/** All requests with status, grouped by assessment — for the operator console. */
export async function requestsByAssessment(): Promise<
  Map<string, { name: string; status: RequestStatus }[]>
> {
  const rows = await query<{ assessment_id: string; name: string; status: RequestStatus }>(
    `SELECT r.assessment_id, c.name, r.status FROM clinic_requests r
     JOIN clinics c ON c.id = r.clinic_id ORDER BY r.created_at`,
  );
  const map = new Map<string, { name: string; status: RequestStatus }[]>();
  for (const r of rows) {
    map.set(r.assessment_id, [
      ...(map.get(r.assessment_id) ?? []),
      { name: r.name, status: r.status || "requested" },
    ]);
  }
  return map;
}
