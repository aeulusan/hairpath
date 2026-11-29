import { acceptRequest } from "@/lib/clinic-requests";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Clinic accepts an introduction (form POST from the intro page). Acceptance
// is the disclosure gate: only after this do contact details and photos
// render on the token page.
export async function POST(req: Request) {
  const form = await req.formData();
  const token = form.get("token");
  if (typeof token !== "string" || token.length < 20) {
    return new Response("Bad request", { status: 400 });
  }
  const accepted = await acceptRequest(token);
  if (!accepted) return new Response("Not found", { status: 404 });
  return NextResponse.redirect(new URL(`/intro/${token}`, req.url), 303);
}
