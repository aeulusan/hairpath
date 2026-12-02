"use client";

import type { AiResult, AiStatus } from "@/lib/types";
import { animate, motion } from "motion/react";
import { useEffect, useState } from "react";

const CANDIDACY_COPY: Record<
  AiResult["candidacy"],
  { label: string; tone: string; blurb: string }
> = {
  good_candidate: {
    label: "Likely a good candidate",
    tone: "bg-emerald-50 text-emerald-900 border-emerald-200",
    blurb:
      "Based on your photos and answers, a transplant looks like a realistic option worth discussing with a doctor.",
  },
  possible_candidate: {
    label: "Possibly a candidate",
    tone: "bg-amber-50 text-amber-900 border-amber-200",
    blurb: "There are open questions a doctor needs to assess before surgery makes sense.",
  },
  medical_first: {
    label: "Medication first",
    tone: "bg-sky-50 text-sky-900 border-sky-200",
    blurb:
      "Stabilizing your hair loss with medication is likely the right first step — surgery now could mean chasing ongoing loss.",
  },
  not_suitable: {
    label: "A transplant doesn't look suitable",
    tone: "bg-zinc-100 text-zinc-800 border-zinc-200",
    blurb:
      "Based on what's visible, surgery isn't a promising option. A dermatologist can advise on alternatives.",
  },
  insufficient_photos: {
    label: "Photos weren't clear enough",
    tone: "bg-zinc-100 text-zinc-800 border-zinc-200",
    blurb: "We couldn't assess reliably from these photos. Retake them in brighter light and try again.",
  },
};

const STAGES = ["I", "II", "III", "IV", "V", "VI", "VII"];

function parseNorwoodStage(norwood: string): number | null {
  const m = norwood.match(/norwood\s+(VII|VI|V|IV|III|II|I)\b/i);
  if (!m) return null;
  return STAGES.indexOf(m[1].toUpperCase());
}

const reveal = (delay: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay },
});

export default function ResultView({
  firstName,
  aiStatus,
  result,
  consentClinicSharing,
}: {
  firstName: string;
  aiStatus: AiStatus;
  result: AiResult | null;
  consentClinicSharing: boolean;
}) {
  const stageIndex = result ? parseNorwoodStage(result.norwood) : null;

  return (
    <div>
      <motion.h1 {...reveal(0)} className="font-display text-4xl text-zinc-950">
        {firstName ? `Your assessment, ${firstName}` : "Your assessment"}
      </motion.h1>

      {aiStatus === "mock" && (
        <motion.p {...reveal(0.05)} className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Demo mode: this is a sample result (no ANTHROPIC_API_KEY configured).
        </motion.p>
      )}
      {aiStatus === "error" && (
        <motion.p {...reveal(0.05)} className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          The analysis couldn&apos;t be completed. Our team has your submission and will follow up by email.
        </motion.p>
      )}

      {result && (
        <div className="mt-6 space-y-5">
          <motion.div
            {...reveal(0.1)}
            className={`rounded-3xl border p-6 ${CANDIDACY_COPY[result.candidacy].tone}`}
          >
            <p className="text-sm font-medium opacity-70">Overall</p>
            <p className="mt-0.5 text-2xl font-bold">{CANDIDACY_COPY[result.candidacy].label}</p>
            <p className="mt-1.5 text-sm">{CANDIDACY_COPY[result.candidacy].blurb}</p>
          </motion.div>

          {stageIndex !== null && (
            <motion.section {...reveal(0.2)} className="rounded-3xl border border-zinc-200 p-6">
              <h2 className="font-semibold text-zinc-900">Where you are on the Norwood scale</h2>
              <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
                {STAGES.map((stage, i) => (
                  <motion.div
                    key={stage}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.07 }}
                    className={`flex flex-col items-center gap-1 rounded-xl py-2.5 ${
                      i === stageIndex
                        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/30"
                        : "bg-zinc-50 text-zinc-400"
                    }`}
                  >
                    <HeadIcon stage={i} active={i === stageIndex} />
                    <span className="text-xs font-semibold">{stage}</span>
                  </motion.div>
                ))}
              </div>
              <p className="mt-3 text-sm text-zinc-600">{result.norwood}</p>
            </motion.section>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <motion.div {...reveal(0.3)} className="rounded-3xl border border-zinc-200 p-6">
              <p className="text-sm text-zinc-500">Estimated stage</p>
              <p className="mt-1 text-2xl font-bold text-zinc-900">{result.norwood}</p>
            </motion.div>
            <motion.div {...reveal(0.38)} className="rounded-3xl border border-zinc-200 p-6">
              <p className="text-sm text-zinc-500">Estimated grafts (one session)</p>
              <p className="mt-1 text-2xl font-bold text-zinc-900">
                {result.graftRange ? (
                  <>
                    <Ticker value={result.graftRange.min} />–<Ticker value={result.graftRange.max} />
                  </>
                ) : (
                  "—"
                )}
              </p>
            </motion.div>
          </div>

          {result.observations.length > 0 && (
            <motion.section {...reveal(0.45)} className="rounded-3xl border border-zinc-200 p-6">
              <h2 className="font-semibold text-zinc-900">What we observed</h2>
              <ul className="mt-3 space-y-2.5">
                {result.observations.map((o, i) => (
                  <motion.li
                    key={o}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.55 + i * 0.08 }}
                    className="flex gap-2.5 text-sm text-zinc-700"
                  >
                    <span className="mt-0.5 flex h-4.5 w-4.5 flex-none items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
                      {i + 1}
                    </span>
                    {o}
                  </motion.li>
                ))}
              </ul>
            </motion.section>
          )}

          {result.redFlags.length > 0 && (
            <motion.section {...reveal(0.5)} className="rounded-3xl border border-amber-200 bg-amber-50 p-6">
              <h2 className="font-semibold text-amber-900">Worth raising with a doctor</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-amber-900">
                {result.redFlags.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </motion.section>
          )}

          <motion.section {...reveal(0.55)} className="rounded-3xl border border-zinc-200 p-6">
            <h2 className="font-semibold text-zinc-900">Recommended next step</h2>
            <p className="mt-1.5 text-sm text-zinc-700">{result.recommendedNextStep}</p>
            <p className="mt-2 text-xs text-zinc-400">Confidence: {result.confidence}</p>
          </motion.section>

          <motion.section {...reveal(0.6)} className="relative overflow-hidden rounded-3xl bg-zinc-900 p-6 text-white">
            <div className="pointer-events-none absolute -top-16 right-0 h-48 w-48 rounded-full bg-emerald-500/20 blur-3xl" />
            {consentClinicSharing ? (
              <>
                <h2 className="relative font-semibold">What happens now</h2>
                <p className="relative mt-1.5 text-sm text-zinc-300">
                  Your case will be shared with verified clinics that match your situation and budget. A
                  clinic&apos;s medical team reviews your photos and contacts you with a doctor-confirmed
                  plan — usually within 1–2 business days.
                </p>
              </>
            ) : (
              <>
                <h2 className="relative font-semibold">Want a doctor-reviewed plan?</h2>
                <p className="relative mt-1.5 text-sm text-zinc-300">
                  You chose not to share your case with clinics — nothing has been sent. If you&apos;d like
                  verified clinics to review your photos and send a real quote, reply to your confirmation
                  email and we&apos;ll arrange it.
                </p>
              </>
            )}
          </motion.section>
        </div>
      )}

      <motion.p {...reveal(0.65)} className="mt-8 text-sm text-zinc-600">
        This estimate is the same whether or not you ever get surgery — we have nothing to sell
        you, and &quot;not yet&quot; or &quot;medication first&quot; are answers we give often.
      </motion.p>
      <motion.p {...reveal(0.7)} className="mt-3 text-xs text-zinc-500">
        This is an educational estimate generated by AI from your photos and answers. It is not a
        diagnosis, medical advice, or a treatment recommendation, and we do not recommend any
        medication — never start or stop one without consulting a licensed physician. Final
        assessment always comes from a licensed physician.
      </motion.p>
    </div>
  );
}

/** Animated count-up number. */
function Ticker({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const controls = animate(0, value, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [value]);
  return <span>{display.toLocaleString()}</span>;
}

/** Tiny head glyph whose hair coverage shrinks with the stage. */
function HeadIcon({ stage, active }: { stage: number; active: boolean }) {
  const fraction = 1 - stage / 7.5;
  const half = (10 + 70 * fraction) * (Math.PI / 180);
  const cx = 14,
    cy = 15,
    r = 10;
  // toFixed keeps the SVG path string identical between SSR and client
  // hydration (raw float formatting can differ in the last digits).
  const x1 = (cx + r * Math.cos(-Math.PI / 2 - half)).toFixed(3);
  const y1 = (cy + r * Math.sin(-Math.PI / 2 - half)).toFixed(3);
  const x2 = (cx + r * Math.cos(-Math.PI / 2 + half)).toFixed(3);
  const y2 = (cy + r * Math.sin(-Math.PI / 2 + half)).toFixed(3);
  return (
    <svg viewBox="0 0 28 28" className="h-7 w-7">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeWidth="1.6" opacity={active ? 0.9 : 0.5} />
      <path
        d={`M ${x1} ${y1} A ${r + 2.5} ${r + 2.5} 0 0 1 ${x2} ${y2}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        opacity={active ? 1 : 0.55}
      />
    </svg>
  );
}
