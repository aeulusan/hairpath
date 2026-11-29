import { updateLeadStatus } from "@/lib/db";
import { LEAD_STATUSES, LeadStatus } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const form = await req.formData();
  const token = form.get("token");
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || token !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }

  const id = form.get("id");
  const status = form.get("status");
  if (
    typeof id !== "string" ||
    typeof status !== "string" ||
    !LEAD_STATUSES.includes(status as LeadStatus)
  ) {
    return new Response("Bad request", { status: 400 });
  }

  await updateLeadStatus(id, status as LeadStatus);
  const back = new URL(`/admin?token=${encodeURIComponent(token as string)}`, req.url);
  return Response.redirect(back, 303);
}
