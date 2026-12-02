import { addClinicRequests } from "@/lib/clinic-requests";
import { query } from "@/lib/data";
import { getAssessment } from "@/lib/db";
import { listClinics } from "@/lib/discover-db";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const bodySchema = z.object({
  assessmentId: z.string().min(10).max(40),
  clinicIds: z.array(z.number().int()).min(1).max(5),
  // Supplied when the assessment was made anonymously: introductions need a
  // reachable patient, so contact is collected at request time.
  contact: z
    .object({ name: z.string().min(1).max(120), email: z.string().email().max(200) })
    .optional(),
});

// Patient-initiated introduction requests. Gated on the assessment outcome:
// we never offer clinic introductions to people we told "medication first" /
// "not suitable" — the honesty has to hold in the conversion step too.
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { assessmentId, clinicIds, contact } = parsed.data;

  // The unguessable assessment id is the auth: only someone holding the
  // result link can request introductions for it.
  const row = await getAssessment(assessmentId);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const candidacy = row.ai_result?.candidacy;
  if (
    row.ai_status !== "ok" ||
    (candidacy !== "good_candidate" && candidacy !== "possible_candidate")
  ) {
    return NextResponse.json(
      { error: "Introductions are only offered for candidate assessments" },
      { status: 403 },
    );
  }

  // Clinics must be able to reach the patient: contact on file, or in body.
  if (!row.email) {
    if (!contact) {
      return NextResponse.json(
        { error: "Contact details are required to request introductions" },
        { status: 400 },
      );
    }
    await query(`UPDATE assessments SET name = $1, email = $2 WHERE id = $3`, [
      contact.name,
      contact.email,
      assessmentId,
    ]);
  }

  const validIds = new Set((await listClinics()).map((c) => c.id));
  const ids = clinicIds.filter((id) => validIds.has(id));
  if (ids.length === 0) {
    return NextResponse.json({ error: "No valid clinics selected" }, { status: 400 });
  }

  const { added, notified } = await addClinicRequests(assessmentId, ids);
  return NextResponse.json({ requested: added, notified });
}
