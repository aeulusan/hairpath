import { setProfileStatus } from "@/lib/discover-db";

export const runtime = "nodejs";

// Approve / unpublish a clinic profile from the admin page (form POST).
export async function POST(req: Request) {
  const form = await req.formData();
  const token = form.get("token");
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || token !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }
  const clinicId = Number(form.get("clinic_id"));
  const action = form.get("action");
  if (!Number.isInteger(clinicId) || (action !== "approve" && action !== "unpublish")) {
    return new Response("Bad request", { status: 400 });
  }
  await setProfileStatus(clinicId, action === "approve" ? "approved" : "draft");
  const back = new URL(`/admin?token=${encodeURIComponent(String(token))}`, req.url);
  return Response.redirect(back, 303);
}
