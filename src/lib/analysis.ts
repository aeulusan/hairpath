import Anthropic from "@anthropic-ai/sdk";
import { recordAiTrace } from "./ai-trace";
import { AiResult, aiResultSchema, Intake } from "./types";

const DEFAULT_MODEL = "claude-opus-5-5";
const PROMPT_VERSION = "v1";

const ASSESSMENT_TOOL: Anthropic.Tool = {
  name: "report_assessment",
  description: "Report the structured, educational hair-loss assessment.",
  // strict + additionalProperties:false guarantee schema-valid arguments now
  // that forced tool_choice is gone (removed from the API on current models).
  strict: true,
  input_schema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {
      norwood: {
        type: "string",
        description:
          "Estimated Norwood-Hamilton stage (or Ludwig scale for female pattern loss), e.g. 'Norwood III vertex'.",
      },
      candidacy: {
        type: "string",
        enum: [
          "good_candidate",
          "possible_candidate",
          "medical_first",
          "not_suitable",
          "insufficient_photos",
        ],
        description:
          "Conservative candidacy call. Use 'medical_first' when medication/dermatology should precede surgery (e.g. early loss, young age, diffuse pattern). Use 'insufficient_photos' when image quality or coverage prevents assessment.",
      },
      graftRange: {
        type: ["object", "null"],
        additionalProperties: false,
        properties: {
          min: { type: "integer" },
          max: { type: "integer" },
        },
        required: ["min", "max"],
        description:
          "Estimated graft range for one FUE/DHI session, or null when candidacy is not good/possible.",
      },
      observations: {
        type: "array",
        items: { type: "string" },
        description:
          "Plain-language observations (at most 8): pattern, density, donor quality, hairline shape.",
      },
      redFlags: {
        type: "array",
        items: { type: "string" },
        description:
          "Concerns to raise with a doctor: signs of diffuse/unpatterned loss, scalp conditions, scarring, unrealistic expectations given donor supply. Empty if none.",
      },
      recommendedNextStep: {
        type: "string",
        description: "One concrete, honest next step for this person.",
      },
      confidence: { type: "string", enum: ["low", "medium", "high"] },
    },
    required: [
      "norwood",
      "candidacy",
      "graftRange",
      "observations",
      "redFlags",
      "recommendedNextStep",
      "confidence",
    ],
  },
};

const SYSTEM_PROMPT = `You assist with an educational, preliminary hair-loss self-assessment for people researching hair transplants. You are NOT providing a diagnosis or medical advice; the output is an educational estimate that a licensed doctor at a clinic will review before any treatment decision.

Rules:
- Be conservative and honest. It is better to say "possible_candidate" or "medical_first" than to overpromise.
- Young age (18-24), short loss duration, or no medication history usually warrants "medical_first": stabilizing loss with medication before surgery is standard practice.
- Judge donor-area quality from the back-of-head photo; if it is missing or unusable, lower confidence and say so.
- If photos are blurry, dark, occluded, or do not show scalp/hairline, use candidacy "insufficient_photos" rather than guessing.
- If the photos do not appear to show a human scalp/head, use "insufficient_photos".
- Graft ranges should be a realistic single-session range, not a lifetime total.
- Write observations in plain, respectful language a layperson can understand.
- Never invent findings you cannot see in the photos.
- Always report your assessment by calling the report_assessment tool; never answer in plain text.`;

export interface AnalysisPhoto {
  angle: string;
  base64: string;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
}

export type AnalysisOutcome =
  | { status: "ok"; result: AiResult }
  | { status: "mock"; result: AiResult }
  | { status: "error"; error: string };

function intakeSummary(intake: Intake): string {
  return [
    `Age band: ${intake.ageBand}`,
    `Sex: ${intake.sex}`,
    `Hair loss duration: ${intake.lossDuration}`,
    `Family history of pattern loss: ${intake.familyHistory ? "yes" : "no"}`,
    `Medications tried: ${intake.medsTried.join(", ") || "none"}`,
    `Prior transplant: ${intake.priorTransplant ? "yes" : "no"}`,
    intake.notes ? `Notes from the person: ${intake.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const MOCK_RESULT: AiResult = {
  norwood: "Norwood III (demo result)",
  candidacy: "possible_candidate",
  graftRange: { min: 2000, max: 2800 },
  observations: [
    "This is a demo result generated without an API key (set ANTHROPIC_API_KEY to enable real analysis).",
    "Frontal hairline shows temple recession consistent with early pattern loss.",
    "Donor area appears adequate in the demo scenario.",
  ],
  redFlags: [],
  recommendedNextStep:
    "Share your case with a verified clinic for a doctor-reviewed plan and quote.",
  confidence: "low",
};

export async function analyzePhotos(params: {
  photos: AnalysisPhoto[];
  intake: Intake;
  /** Assessment id, so the trace links back to the lead. */
  traceRefId?: string;
}): Promise<AnalysisOutcome> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { status: "mock", result: MOCK_RESULT };
  }

  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  // Photo bytes stay out of the trace; the originals live with the lead.
  const requestSummary = {
    intake: params.intake,
    photos: params.photos.map((p) => ({
      angle: p.angle,
      mediaType: p.mediaType,
      base64Chars: p.base64.length,
    })),
  };
  const startedAt = Date.now();

  try {
    const client = new Anthropic();
    const content: Anthropic.ContentBlockParam[] = [
      {
        type: "text",
        text: `Self-reported background:\n${intakeSummary(params.intake)}\n\nPhotos follow, each preceded by its angle label. Assess and report via the report_assessment tool.`,
      },
    ];
    for (const photo of params.photos) {
      content.push({ type: "text", text: `Angle: ${photo.angle}` });
      content.push({
        type: "image",
        source: {
          type: "base64",
          media_type: photo.mediaType,
          data: photo.base64,
        },
      });
    }

    const response = await client.messages.create({
      model,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      tools: [ASSESSMENT_TOOL],
      tool_choice: { type: "auto" },
      messages: [{ role: "user", content }],
    });

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
    );
    const parsed = toolUse ? aiResultSchema.safeParse(toolUse.input) : null;
    const validationError =
      response.stop_reason === "max_tokens"
        ? "Output truncated at max_tokens"
        : !toolUse
          ? "Model returned no structured result"
          : parsed && !parsed.success
            ? `Result failed validation: ${parsed.error.message}`
            : null;

    recordAiTrace({
      caller: "assessment",
      refId: params.traceRefId ?? null,
      model,
      promptVersion: PROMPT_VERSION,
      requestSummary,
      responseRaw: response.content,
      stopReason: response.stop_reason,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      cacheReadTokens: response.usage.cache_read_input_tokens,
      cacheCreationTokens: response.usage.cache_creation_input_tokens,
      durationMs: Date.now() - startedAt,
      status: validationError ? "error" : "ok",
      error: validationError,
    });

    if (validationError || !parsed?.success) {
      return { status: "error", error: validationError ?? "invalid result" };
    }
    return { status: "ok", result: parsed.data };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    recordAiTrace({
      caller: "assessment",
      refId: params.traceRefId ?? null,
      model,
      promptVersion: PROMPT_VERSION,
      requestSummary,
      responseRaw: null,
      stopReason: null,
      inputTokens: null,
      outputTokens: null,
      cacheReadTokens: null,
      cacheCreationTokens: null,
      durationMs: Date.now() - startedAt,
      status: "error",
      error: message,
    });
    return { status: "error", error: message };
  }
}
