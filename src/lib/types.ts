import { z } from "zod";

export const PHOTO_ANGLES = [
  {
    key: "front",
    label: "Front hairline",
    required: true,
    hint: "Face the camera straight on, hair pushed back off the forehead, in daylight or bright indoor light.",
  },
  {
    key: "crown",
    label: "Crown / top of head",
    required: true,
    hint: "Tilt your head down toward the camera, or have someone photograph the top of your head.",
  },
  {
    key: "donor",
    label: "Back of head (donor area)",
    required: true,
    hint: "Have someone photograph the back of your head. This area determines what a transplant can achieve.",
  },
  {
    key: "left_temple",
    label: "Left temple",
    required: false,
    hint: "Turn your head to the right so the left side of your hairline is visible.",
  },
  {
    key: "right_temple",
    label: "Right temple",
    required: false,
    hint: "Turn your head to the left so the right side of your hairline is visible.",
  },
] as const;

export type PhotoAngleKey = (typeof PHOTO_ANGLES)[number]["key"];

export const intakeSchema = z.object({
  ageBand: z.enum(["18-24", "25-34", "35-44", "45-54", "55+"]),
  sex: z.enum(["male", "female"]),
  lossDuration: z.enum(["<1y", "1-3y", "3-10y", ">10y"]),
  familyHistory: z.boolean(),
  medsTried: z.array(
    z.enum(["finasteride", "minoxidil", "dutasteride", "none", "other"]),
  ),
  priorTransplant: z.boolean(),
  budgetBandUsd: z.enum(["<3000", "3000-6000", "6000-10000", ">10000", "unsure"]),
  travelWindow: z.enum(["asap", "3m", "6m", "12m", "researching"]),
  notes: z.string().max(2000).optional().default(""),
});
export type Intake = z.infer<typeof intakeSchema>;

export const contactSchema = z.object({
  // Contact details are OPTIONAL at assessment time: the result is instant and
  // anonymous-friendly. They become required only when the patient requests
  // clinic introductions (collected in the picker if missing).
  name: z.string().max(120).optional().default(""),
  email: z.union([z.literal(""), z.string().email().max(200)]).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  country: z.string().max(80).optional().default(""),
  // Required: processing health photos for the educational estimate.
  consentProcessing: z.literal(true),
  // Required: acknowledges this is educational, not medical advice.
  consentEducational: z.literal(true),
  // Sharing consent now happens post-result via the clinic picker (the
  // explicit consent event); kept for API compatibility.
  consentClinicSharing: z.boolean().optional().default(false),
});
export type Contact = z.infer<typeof contactSchema>;

export const aiResultSchema = z.object({
  norwood: z
    .string()
    .describe("Estimated Norwood-Hamilton stage (or Ludwig for female pattern), e.g. 'Norwood III vertex'."),
  candidacy: z.enum([
    "good_candidate",
    "possible_candidate",
    "medical_first",
    "not_suitable",
    "insufficient_photos",
  ]),
  graftRange: z
    .object({ min: z.number().int(), max: z.number().int() })
    .nullable(),
  observations: z.array(z.string()).max(8),
  redFlags: z.array(z.string()).max(6),
  recommendedNextStep: z.string(),
  confidence: z.enum(["low", "medium", "high"]),
});
export type AiResult = z.infer<typeof aiResultSchema>;

export type AiStatus = "pending" | "ok" | "mock" | "error";

export type LeadStatus = "new" | "contacted" | "forwarded" | "booked" | "closed";
export const LEAD_STATUSES: LeadStatus[] = [
  "new",
  "contacted",
  "forwarded",
  "booked",
  "closed",
];

export interface StoredPhoto {
  angle: PhotoAngleKey;
  path: string; // storage key, relative
  mediaType: string;
}

export interface AssessmentRow {
  id: string;
  created_at: number;
  name: string;
  email: string;
  phone: string;
  country: string;
  intake: Intake;
  photos: StoredPhoto[];
  consent_clinic_sharing: boolean;
  consent_at: number;
  ai_status: AiStatus;
  ai_result: AiResult | null;
  ai_error: string | null;
  status: LeadStatus;
}
