import { AnalysisPhoto, analyzePhotos } from "@/lib/analysis";
import { insertAssessment, updateAiResult } from "@/lib/db";
import { admitAssessment, clientIp, RATE_MESSAGES } from "@/lib/rate-limit";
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

  // Valid submission — now gate: every accepted one triggers a paid vision
  // call, so per-IP and global daily ceilings apply before any work happens.
  const decision = await admitAssessment(clientIp(req));
  if (!decision.allowed) {
    return NextResponse.json({ error: RATE_MESSAGES[decision.reason] }, { status: 429 });
  }

  const id = nanoid();
  const storedPhotos: StoredPhoto[] = [];
  const analysisPhotos: AnalysisPhoto[] = [];

  for (const { angle, file } of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    // The browser flow always sends JPEG (client-side compression re-encodes),
    // but honor the real type for clients that bypass it — a mislabeled type
    // makes the vision API reject the image.
    const mediaType = (["image/jpeg", "image/png", "image/webp"] as const).find(
      (t) => t === file.type,
    );
    if (!mediaType) {
      return NextResponse.json(
        { error: `Unsupported image type for "${angle}" (JPEG, PNG or WebP only)` },
        { status: 400 },
      );
    }
    const ext = mediaType === "image/jpeg" ? "jpg" : mediaType.slice(6);
    const key = `${id}/${angle}.${ext}`;
    await storage.save(key, buffer);
    storedPhotos.push({ angle, path: key, mediaType });
    analysisPhotos.push({
      angle,
      base64: buffer.toString("base64"),
      mediaType,
    });
  }

  const contact = contactParsed.data;
  await insertAssessment({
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
    await updateAiResult(id, "error", null, outcome.error);
  } else {
    await updateAiResult(id, outcome.status, outcome.result, null);
  }

  return NextResponse.json({ id });
}
