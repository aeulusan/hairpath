import { addClinicRequests } from "@/lib/clinic-requests";
import { getAssessment } from "@/lib/db";
import { listClinics } from "@/lib/discover-db";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const bodySchema = z.object({
  assessmentId: z.string().min(10).max(40),
  clinicIds: z.array(z.number().int()).min(1).max(5),
});

// Patient-initiated introduction requests. Gated on the assessment outcome:
// we never offer clinic introductions to people we told "medication first" /
// "not suitable" — the honesty has to hold in the conversion step too.
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { assessmentId, clinicIds } = parsed.data;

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

  const validIds = new Set((await listClinics()).map((c) => c.id));
  const ids = clinicIds.filter((id) => validIds.has(id));
  if (ids.length === 0) {
    return NextResponse.json({ error: "No valid clinics selected" }, { status: 400 });
  }

  const { added, notified } = await addClinicRequests(assessmentId, ids);
  return NextResponse.json({ requested: added, notified });
}
