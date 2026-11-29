import { getRequestByToken } from "@/lib/clinic-requests";
import { getAssessment } from "@/lib/db";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

// Photo access for an ACCEPTED introduction only: the accept token is the
// capability, and acceptance is the disclosure gate.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const angle = url.searchParams.get("angle") ?? "";

  const request = await getRequestByToken(token);
  if (!request || request.status !== "accepted") {
    return new Response("Not found", { status: 404 });
  }
  const row = await getAssessment(request.assessment_id);
  const photo = row?.photos.find((p) => p.angle === angle);
  if (!row || !photo) return new Response("Not found", { status: 404 });

  const signedUrl = await storage.getSignedReadUrl?.(photo.path);
  if (signedUrl) return Response.redirect(signedUrl, 302);

  const buffer = await storage.read(photo.path);
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": photo.mediaType, "Cache-Control": "private, no-store" },
  });
}
