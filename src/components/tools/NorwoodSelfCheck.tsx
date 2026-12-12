"use client";

import Link from "next/link";
import { useState } from "react";
import { HeadIcon, NORWOOD_PATTERNS } from "./NorwoodHeads";

// Norwood self-check: pick the closest pattern, get an honest read on the
// stage. Graft ranges come from the how-many-grafts guide's published table;
// the stage text stays directional ("what people at this stage usually
// weigh"), never diagnostic or prescriptive.

interface StageInfo {
  meaning: string;
  nextStep: string;
  grafts: string | null;
  link?: { href: string; label: string };
  tone: "calm" | "neutral" | "serious";
}

const STAGE_INFO: Record<string, StageInfo> = {
  "1": {
    meaning:
      "A full hairline, or at most the slight, even settling many hairlines go through after the teens. The Norwood classification doesn't count this as balding.",
    nextStep:
      "Nothing to treat. If you're worried, take a front and top photo in consistent light and compare against the same photos in a year — change over time is the only signal that matters at this stage.",
    grafts: null,
    tone: "calm",
  },
  "2": {
    meaning:
      "Early, symmetric recession at the temples. This zone is genuinely ambiguous: many surgeons read it as a mature hairline rather than progressive loss.",
    nextStep:
      "Usually: watch, don't operate. The question isn't the shape today but whether it's moving — yearly photos answer that. If it is progressing, stabilizing early beats restoring later.",
    grafts: "500–900 if surgery is ever chosen — most people at stage 2 shouldn't rush to it",
    link: {
      href: "/guides/norwood-3-do-i-need-a-transplant",
      label: "Why early stages usually mean medication, not surgery",
    },
    tone: "calm",
  },
  "3": {
    meaning:
      "Deep, clear temple recession — the first stage the Norwood classification formally counts as balding, and the first most surgeons will treat.",
    nextStep:
      "The common advice at this stage is to stabilize the loss before restoring it: in the studies our guide covers, medication stabilized or improved most men who kept taking it. A transplant into actively progressing loss chases a retreating hairline.",
    grafts: "1,000–1,600",
    link: {
      href: "/guides/norwood-3-do-i-need-a-transplant",
      label: "Norwood 3: do you actually need a transplant yet?",
    },
    tone: "neutral",
  },
  "3V": {
    meaning:
      "Stage-3 temples plus visible thinning at the crown — two separate zones starting to move at once.",
    nextStep:
      "Same logic as stage 3, applied twice: stabilization matters even more because two zones are progressing, and any surgical plan should budget both rather than restore the hairline while the crown keeps thinning.",
    grafts:
      "published tables place 3-vertex needs between the stage-3 and stage-4 ranges",
    link: {
      href: "/guides/norwood-3-do-i-need-a-transplant",
      label: "The medication-first case, with the study numbers",
    },
    tone: "neutral",
  },
  "4": {
    meaning:
      "Recession has deepened past the temples and the crown has a clear bald spot, with a solid band of hair still bridging the two.",
    nextStep:
      "This is combination territory — stabilize what remains, restore what's gone. Plans at this stage differ more between clinics than at any other, which makes a second opinion worth its cost.",
    grafts: "2,000–2,500",
    link: { href: "/tools/graft-calculator", label: "See what that costs per country" },
    tone: "neutral",
  },
  "5": {
    meaning:
      "The frontal loss is large, the crown is larger, and the bridge between them is narrowing — the pattern is heading toward merging.",
    nextStep:
      "Donor math starts to dominate the decision here: what you spend on the front isn't available for the crown later. The plan — and its assumptions about your future loss — matters more than the quote.",
    grafts: "2,000–3,500",
    link: { href: "/tools/graft-calculator", label: "Run the donor-budget math" },
    tone: "neutral",
  },
  "6": {
    meaning:
      "Front and crown have merged into one bald area; hair remains on the sides and back.",
    nextStep:
      "A restoration this size can consume most of a lifetime donor supply in one plan. At this scale, who actually performs the surgery — and how conservatively the donor is managed — matters far more than the price.",
    grafts: "4,000–5,500, often across two sessions",
    link: {
      href: "/clinics/who-performs-your-surgery",
      label: "The question to ask before comparing prices",
    },
    tone: "serious",
  },
  "7": {
    meaning:
      "The most advanced pattern: a horseshoe of hair at the sides and back, bald everywhere above it.",
    nextStep:
      "Full coverage usually isn't achievable — the honest conversation is about prioritizing the frontal zone and setting density expectations, not about technique. Be wary of anyone promising otherwise.",
    grafts: "5,000–6,000+, typically two sessions, donor supply permitting",
    link: {
      href: "/clinics/who-performs-your-surgery",
      label: "What a realistic plan sounds like",
    },
    tone: "serious",
  },
};

const TONE_STYLES = {
  calm: "border-emerald-200 bg-emerald-50/50",
  neutral: "border-zinc-200 bg-white",
  serious: "border-amber-200 bg-amber-50/50",
} as const;

export default function NorwoodSelfCheck() {
  const [stageId, setStageId] = useState<string | null>(null);
  const pattern = stageId ? NORWOOD_PATTERNS.find((p) => p.id === stageId)! : null;
  const info = stageId ? STAGE_INFO[stageId] : null;

  return (
    <div className="mt-8 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
      <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
        Pick the pattern closest to yours (top view, front at the top)
      </p>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {NORWOOD_PATTERNS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setStageId(p.id)}
            aria-pressed={p.id === stageId}
            className={`flex flex-col items-center gap-1 rounded-2xl border p-2 transition sm:p-3 ${
              p.id === stageId
                ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30"
                : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
            }`}
          >
            <HeadIcon pattern={p} selected={p.id === stageId} className="h-14 w-12" />
            <span className="text-xs font-semibold text-zinc-800">{p.id}</span>
          </button>
        ))}
      </div>

      {!info && (
        <p className="mt-4 text-sm text-zinc-500">
          Check your temples in a mirror, then take a phone photo of your crown — it&apos;s the
          zone everyone mis-grades, because you can&apos;t see it directly.
        </p>
      )}

      {info && pattern && (
        <div className={`mt-5 rounded-2xl border p-5 ${TONE_STYLES[info.tone]}`}>
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            {pattern.label} — {pattern.desc.toLowerCase()}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-zinc-800">{info.meaning}</p>
          <p className="mt-3 text-[15px] leading-relaxed text-zinc-700">
            <span className="font-semibold text-zinc-900">The usual next step: </span>
            {info.nextStep}
          </p>
          {info.grafts && (
            <p className="mt-3 text-sm text-zinc-600">
              <span className="font-semibold">If surgery enters the picture:</span> published
              tables put this stage at <span className="font-semibold">{info.grafts}</span>{" "}
              grafts.{" "}
              <Link href="/tools/graft-calculator" className="underline underline-offset-2">
                Adjust for your hair in the calculator →
              </Link>
            </p>
          )}
          {info.link && (
            <p className="mt-3 text-sm">
              <Link
                href={info.link.href}
                className="font-medium text-emerald-800 underline underline-offset-2"
              >
                {info.link.label} →
              </Link>
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl bg-zinc-100 p-4 sm:flex-row sm:items-center">
        <p className="text-sm text-zinc-700">
          A mirror guess is directional at best — your crown is literally a blind spot. Photos
          grade it properly, free, in about two minutes.
        </p>
        <Link
          href="/assessment"
          className="shrink-0 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Get a photo-based estimate
        </Link>
      </div>
    </div>
  );
}
