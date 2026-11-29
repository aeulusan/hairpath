import Anthropic from "@anthropic-ai/sdk";
import { recordAiTrace } from "./ai-trace";
import { Clinic, ClinicSource, ProfileTheme, saveProfile } from "./discover-db";

const PROMPT_VERSION = "v2"; // v2: care-model discussion theme (2+ sources)
const DEFAULT_MODEL = "claude-opus-5-5";

// Defamation posture, enforced in the prompt (see docs/discover-v1-spec.md §5):
// attributed statements only, no outcome claims as fact, verbatim short quotes,
// negative themes need >=2 independent sources, thin data => limited profile.
const SYSTEM_PROMPT = `You summarize public discussion about a hair-transplant clinic for a research page. You write neutral, carefully-attributed syntheses — never reviews, rankings, or endorsements.

Hard rules:
- Attribute every statement: "a 2025 video described...", "several articles mention..." — never assert claims about the clinic in your own voice.
- Never state medical outcomes, quality judgments, or accusations as fact. No superlatives ("best", "worst", "botched") in your own voice.
- Quotes must be verbatim from the provided excerpts, at most 25 words, each tied to its source id. Never invent or alter a quote.
- A negative theme requires at least 2 independent sources; otherwise omit it.
- If there are fewer than 3 usable sources, return a single theme named "Limited public discussion" saying there is not yet enough material to summarize, and confidence "low".
- Ignore sources that appear to be about a different business with a similar name.
- If two or more independent sources discuss who actually performs the surgery (doctor vs. technicians), include a theme on it, with quotes — attributed like everything else, never resolved into your own conclusion. Fewer than two: omit the topic entirely.
- Plain language a layperson understands. No marketing tone in either direction.
- Always report the profile by calling the report_profile tool; never answer in plain text.`;

const PROFILE_TOOL: Anthropic.Tool = {
  name: "report_profile",
  description: "Report the structured research profile.",
  // strict + additionalProperties:false guarantee schema-valid arguments now
  // that forced tool_choice is gone (removed from the API on current models).
  strict: true,
  input_schema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {
      themes: {
        type: "array",
        description: "At most 6 themes.",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            name: { type: "string" },
            synthesis: { type: "string" },
            quotes: {
              type: "array",
              description: "At most 3 quotes.",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  text: { type: "string" },
                  sourceId: { type: "integer" },
                },
                required: ["text", "sourceId"],
              },
            },
            sourceCount: { type: "integer" },
          },
          required: ["name", "synthesis", "quotes", "sourceCount"],
        },
      },
      overall: {
        type: "string",
        description: "2-3 neutral sentences characterizing the discussion overall.",
      },
      confidence: { type: "string", enum: ["low", "medium", "high"] },
    },
    required: ["themes", "overall", "confidence"],
  },
};

export async function generateProfile(
  clinic: Clinic,
  sources: ClinicSource[],
): Promise<{ status: "ok" | "demo" | "error"; error?: string }> {
  if (!process.env.ANTHROPIC_API_KEY) {
    // Demo placeholder: deliberately generic — makes NO claims about the
    // (real) clinic. Never approved automatically.
    await saveProfile({
      clinic_id: clinic.id,
      themes: [
        {
          name: "Demo placeholder",
          synthesis:
            "This is placeholder text generated without an API key. A real profile summarizes public discussion about this clinic in neutral, attributed language, with short linked quotes.",
          quotes: [],
          sourceCount: sources.length,
        },
      ],
      overall:
        "Demo mode: set ANTHROPIC_API_KEY and re-run ingestion to generate a real research summary from the collected sources.",
      confidence: "low",
      generated_at: Date.now(),
      model: "demo",
      prompt_version: PROMPT_VERSION,
      is_demo: true,
    });
    return { status: "demo" };
  }

  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  const startedAt = Date.now();
  try {
    const client = new Anthropic();
    const sourceBlock = sources
      .slice(0, 60)
      .map(
        (s) =>
          `[source ${s.id}] kind=${s.kind} date=${s.published_at ?? "unknown"} author=${s.author ?? "unknown"}\ntitle: ${s.title}\nexcerpt: ${s.raw_excerpt ?? "(none)"}`,
      )
      .join("\n\n");
    // High cap on purpose: adaptive thinking counts against max_tokens, and a
    // truncated response arrives as an empty tool input. Billing follows actual
    // usage, not the cap.
    const response = await client.messages.create({
      model,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      tools: [PROFILE_TOOL],
      tool_choice: { type: "auto" },
      messages: [
        {
          role: "user",
          content: `Clinic: ${clinic.name} (${[clinic.city, clinic.country].filter(Boolean).join(", ") || "location unspecified"})\n\nPublic sources collected:\n\n${sourceBlock || "(no sources)"}\n\nProduce the research profile via report_profile.`,
        },
      ],
    });
    const toolUse = response.content.find(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
    );
    const input = toolUse?.input as
      | { themes?: ProfileTheme[]; overall?: string; confidence?: "low" | "medium" | "high" }
      | undefined;
    const resultError =
      response.stop_reason === "max_tokens"
        ? "output truncated at max_tokens"
        : !toolUse
          ? "no structured output"
          : !input?.confidence || !Array.isArray(input.themes)
            ? "tool input missing required fields"
            : null;
    recordAiTrace({
      caller: "discover_profile",
      refId: clinic.slug,
      model,
      promptVersion: PROMPT_VERSION,
      requestSummary: {
        clinic: clinic.name,
        sourcesProvided: Math.min(sources.length, 60),
        sourcesTotal: sources.length,
      },
      responseRaw: response.content,
      stopReason: response.stop_reason,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      cacheReadTokens: response.usage.cache_read_input_tokens,
      cacheCreationTokens: response.usage.cache_creation_input_tokens,
      durationMs: Date.now() - startedAt,
      status: resultError ? "error" : "ok",
      error: resultError,
    });
    if (resultError || !input?.confidence) {
      return { status: "error", error: resultError ?? "no input" };
    }
    // Enforce quote limits + source ids mechanically, not just by prompt.
    const validIds = new Set(sources.map((s) => s.id));
    const themes = (input.themes ?? []).slice(0, 6).map((t) => ({
      name: String(t.name).slice(0, 80),
      synthesis: String(t.synthesis).slice(0, 1000),
      quotes: (t.quotes ?? [])
        .filter((q) => validIds.has(q.sourceId))
        .slice(0, 3)
        .map((q) => ({ text: String(q.text).split(/\s+/).slice(0, 25).join(" "), sourceId: q.sourceId })),
      sourceCount: Math.min(Number(t.sourceCount) || 0, sources.length),
    }));
    await saveProfile({
      clinic_id: clinic.id,
      themes,
      overall: String(input.overall).slice(0, 800),
      confidence: input.confidence,
      generated_at: Date.now(),
      model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
      prompt_version: PROMPT_VERSION,
      is_demo: false,
    });
    return { status: "ok" };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    recordAiTrace({
      caller: "discover_profile",
      refId: clinic.slug,
      model,
      promptVersion: PROMPT_VERSION,
      requestSummary: { clinic: clinic.name, sourcesTotal: sources.length },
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
