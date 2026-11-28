import { getAssessment } from "@/lib/db";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || token !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }

  const id = url.searchParams.get("id") ?? "";
  const angle = url.searchParams.get("angle") ?? "";
  const row = getAssessment(id);
  const photo = row?.photos.find((p) => p.angle === angle);
  if (!row || !photo) return new Response("Not found", { status: 404 });

  const buffer = await storage.read(photo.path);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": photo.mediaType,
      "Cache-Control": "private, no-store",
    },
  });
}
