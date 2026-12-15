import { extractCaseFacts } from "@/lib/case-facts";
import { generateProfile } from "@/lib/discover-analysis";
import { listClinics, listSources, seedClinics } from "@/lib/discover-db";
import { ingestClinic, ingestSacekimiBoard, rematchSources } from "@/lib/ingest";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 300;

// Weekly pipeline trigger: curl -X POST "<host>/api/admin/ingest?token=..."
// Seeds clinics, pulls new sources, regenerates draft profiles.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || url.searchParams.get("token") !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }

  // facts=only: just (re-)extract case facts — used to work through the
  // backlog after a prompt-version bump without re-running ingest+profiles.
  if (url.searchParams.get("facts") === "only") {
    return NextResponse.json({ caseFacts: await extractCaseFacts(400) });
  }

  // rematch=only: re-apply the clinic-name check to stored threads after the
  // seed file's matchTerms change. No searches, no model calls.
  if (url.searchParams.get("rematch") === "only") {
    return NextResponse.json({ rematch: await rematchSources() });
  }

  await seedClinics();
  const clinics = await listClinics();
  const only = url.searchParams.get("slug");
  // Permissioned forum board first, so new sources feed profile regeneration.
  const sacekimi = await ingestSacekimiBoard(clinics);
  const results = [];
  for (const clinic of clinics) {
    if (only && clinic.slug !== only) continue;
    const stats = await ingestClinic(clinic);
    const sources = await listSources(clinic.id);
    const profile = await generateProfile(clinic, sources);
    results.push({ ...stats, sources: sources.length, profile: profile.status, profileError: profile.error });
  }
  // Enrich new reddit/forum threads with structured case facts (for the
  // similar-cases feature on assessment results).
  const caseFacts = await extractCaseFacts();

  if (url.searchParams.get("redirect")) {
    const back = new URL(`/admin?token=${encodeURIComponent(expected)}`, req.url);
    return Response.redirect(back, 303);
  }
  return NextResponse.json({ ran: results.length, sacekimi, caseFacts, results });
}
