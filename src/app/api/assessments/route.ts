import { AnalysisPhoto, analyzePhotos } from "@/lib/analysis";
import { insertAssessment, updateAiResult } from "@/lib/db";
import { storage } from "@/lib/storage";
import { contactSchema, intakeSchema, PHOTO_ANGLES, StoredPhoto } from "@/lib/types";
import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

function parseJsonField(form: FormData, key: string): unknown {
  const raw = form.get(key);
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const form = await req.formData();

  const intakeParsed = intakeSchema.safeParse(parseJsonField(form, "intake"));
  if (!intakeParsed.success) {
    return NextResponse.json({ error: "Invalid intake data" }, { status: 400 });
  }
  const contactParsed = contactSchema.safeParse(parseJsonField(form, "contact"));
  if (!contactParsed.success) {
    return NextResponse.json(
      { error: "Invalid contact data or missing required consent" },
      { status: 400 },
    );
  }

  const files: { angle: (typeof PHOTO_ANGLES)[number]["key"]; file: File }[] = [];
  for (const angle of PHOTO_ANGLES) {
    const file = form.get(`photo_${angle.key}`);
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_PHOTO_BYTES) {
        return NextResponse.json(
          { error: `Photo "${angle.label}" is too large (max 8 MB)` },
          { status: 400 },
        );
      }
      if (!file.type.startsWith("image/")) {
        return NextResponse.json(
          { error: `"${angle.label}" is not an image` },
          { status: 400 },
        );
      }
      files.push({ angle: angle.key, file });
    } else if (angle.required) {
      return NextResponse.json(
        { error: `Missing required photo: ${angle.label}` },
        { status: 400 },
      );
    }
  }

  const id = nanoid();
  const storedPhotos: StoredPhoto[] = [];
  const analysisPhotos: AnalysisPhoto[] = [];

  for (const { angle, file } of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const key = `${id}/${angle}.jpg`;
    await storage.save(key, buffer);
    storedPhotos.push({ angle, path: key, mediaType: "image/jpeg" });
    analysisPhotos.push({
      angle,
      base64: buffer.toString("base64"),
      mediaType: "image/jpeg",
    });
  }

  const contact = contactParsed.data;
  insertAssessment({
    id,
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    country: contact.country,
    intake: intakeParsed.data,
    photos: storedPhotos,
    consentClinicSharing: contact.consentClinicSharing,
  });

  const outcome = await analyzePhotos({
    photos: analysisPhotos,
    intake: intakeParsed.data,
    traceRefId: id,
  });

  if (outcome.status === "error") {
    updateAiResult(id, "error", null, outcome.error);
  } else {
    updateAiResult(id, outcome.status, outcome.result, null);
  }

  return NextResponse.json({ id });
}
