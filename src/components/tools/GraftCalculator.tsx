"use client";

import Link from "next/link";
import { useState } from "react";

// Interactive graft estimator. Every figure traces to the how-many-grafts
// guide (Bernstein tables, StatPearls, PubMed 31613520, AHLA) — this file
// only does arithmetic on those published ranges and says so in the UI.

interface Stage {
  id: string;
  label: string;
  desc: string;
  min: number;
  max: number;
  openEnded?: boolean; // "6,000+" style upper bound
  /** Bald-area shapes drawn over the hair, clipped to the head. */
  bald: React.ReactNode;
}

const STAGES: Stage[] = [
  {
    id: "2",
    label: "Norwood 2",
    desc: "Early temple recession",
    min: 500,
    max: 900,
    bald: (
      <>
        <ellipse cx="27" cy="20" rx="11" ry="9" />
        <ellipse cx="73" cy="20" rx="11" ry="9" />
      </>
    ),
  },
  {
    id: "3",
    label: "Norwood 3",
    desc: "Clear recession at the temples",
    min: 1000,
    max: 1600,
    bald: (
      <>
        <ellipse cx="25" cy="23" rx="14" ry="13" />
        <ellipse cx="75" cy="23" rx="14" ry="13" />
      </>
    ),
  },
  {
    id: "4",
    label: "Norwood 4",
    desc: "Deeper recession plus a thinning crown",
    min: 2000,
    max: 2500,
    bald: (
      <>
        <ellipse cx="24" cy="25" rx="15" ry="15" />
        <ellipse cx="76" cy="25" rx="15" ry="15" />
        <ellipse cx="50" cy="92" rx="11" ry="9" />
      </>
    ),
  },
  {
    id: "5",
    label: "Norwood 5",
    desc: "Large frontal loss, narrowing bridge",
    min: 2000,
    max: 3500,
    bald: (
      <>
        <ellipse cx="50" cy="24" rx="30" ry="18" />
        <ellipse cx="50" cy="90" rx="15" ry="12" />
      </>
    ),
  },
  {
    id: "6",
    label: "Norwood 6",
    desc: "Front and crown merged",
    min: 4000,
    max: 5500,
    bald: <ellipse cx="50" cy="52" rx="28" ry="44" />,
  },
  {
    id: "7",
    label: "Norwood 7",
    desc: "Horseshoe pattern only",
    min: 5000,
    max: 6000,
    openEnded: true,
    bald: <ellipse cx="50" cy="54" rx="33" ry="50" />,
  },
];

const CALIBERS = [
  {
    id: "fine",
    label: "Fine",
    factor: 1.3,
    note: "Fine hair covers less scalp per graft — published planning guidance puts the difference at 30–40% more grafts for the same visual coverage. We apply +30%.",
  },
  {
    id: "medium",
    label: "Medium",
    factor: 1,
    note: "The published stage tables assume average hair caliber, so no adjustment is applied.",
  },
  {
    id: "coarse",
    label: "Coarse / curly",
    factor: 0.85,
    note: "Coarse or curly hair covers more scalp per graft, so plans typically land somewhat below the table range. We apply −15% as an approximation.",
  },
] as const;

// Published per-graft rates from our Turkey cost guide (Haute Living + clinic
// pricing pages). Turkish packages are flat-priced, so they don't scale.
const MARKETS = [
  { label: "Turkey — typical package", flat: "€2,000–5,000", note: "flat, up to a graft cap" },
  { label: "Turkey — top-tier, per graft", perGraft: [1, 4], currency: "€" },
  { label: "United Kingdom, per graft", perGraft: [3, 6], currency: "$" },
  { label: "United States, per graft", perGraft: [4, 10], currency: "$" },
] as const;

const roundTo = (n: number, step: number) => Math.round(n / step) * step;
const fmt = (n: number) => n.toLocaleString("en-US");

function HeadIcon({ stage, selected }: { stage: Stage; selected: boolean }) {
  const clipId = `head-${stage.id}`;
  return (
    <svg viewBox="0 0 100 120" className="h-16 w-14" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="50" cy="60" rx="37" ry="52" />
        </clipPath>
      </defs>
      {/* hair */}
      <ellipse
        cx="50"
        cy="60"
        rx="37"
        ry="52"
        className={selected ? "fill-emerald-900" : "fill-zinc-700"}
      />
      {/* bald areas, scalp-colored, clipped to the head */}
      <g clipPath={`url(#${clipId})`} className={selected ? "fill-emerald-50" : "fill-zinc-200"}>
        {stage.bald}
      </g>
      <ellipse
        cx="50"
        cy="60"
        rx="37"
        ry="52"
        fill="none"
        className={selected ? "stroke-emerald-600" : "stroke-zinc-400"}
        strokeWidth="2.5"
      />
    </svg>
  );
}

export default function GraftCalculator() {
  const [stageId, setStageId] = useState<string>("3");
  const [caliberId, setCaliberId] = useState<string>("medium");

  const stage = STAGES.find((s) => s.id === stageId)!;
  const caliber = CALIBERS.find((c) => c.id === caliberId)!;

  const min = roundTo(stage.min * caliber.factor, 50);
  const max = roundTo(stage.max * caliber.factor, 50);
  const plus = stage.openEnded ? "+" : "";

  // Donor budget: conservative lifetime estimate ≈ 6,000–7,000 grafts (AHLA);
  // we chart against the 6,500 midpoint.
  const DONOR_MID = 6500;
  const donorMinPct = Math.min(100, Math.round((min / DONOR_MID) * 100));
  const rawMaxPct = Math.round((max / DONOR_MID) * 100);
  const donorMaxPct = Math.min(100, rawMaxPct);
  const donorLabel =
    rawMaxPct > 100
      ? donorMinPct >= 100
        ? "~100%+"
        : `~${donorMinPct}–100%+`
      : donorMinPct === donorMaxPct
        ? `~${donorMaxPct}%`
        : `~${donorMinPct}–${donorMaxPct}%`;
  const exceedsSupply = max >= DONOR_MID;

  const sessions =
    max <= 3000
      ? "Usually a single session — within the ~2,500–3,000 grafts commonly cited as the per-session range that avoids visibly thinning the donor area."
      : max <= 5000
        ? "One large session or two sessions — the upper end of this range exceeds the ~2,500–3,000 grafts commonly cited per session."
        : "Commonly split across two sessions; single-day counts this large spend most of a finite donor supply at once.";

  return (
    <div className="mt-8 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
      {/* Stage picker */}
      <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
        1 · Pick the pattern closest to yours (top view)
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStageId(s.id)}
            aria-pressed={s.id === stageId}
            className={`flex flex-col items-center gap-1 rounded-2xl border p-3 transition ${
              s.id === stageId
                ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30"
                : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
            }`}
          >
            <HeadIcon stage={s} selected={s.id === stageId} />
            <span className="text-xs font-semibold text-zinc-800">NW {s.id}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-zinc-500">{stage.desc}.</p>

      {/* Caliber picker */}
      <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-zinc-500">
        2 · Your hair&apos;s thickness
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {CALIBERS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCaliberId(c.id)}
            aria-pressed={c.id === caliberId}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
              c.id === caliberId
                ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                : "border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-zinc-500">{caliber.note}</p>

      {/* Result */}
      <div className="mt-6 rounded-2xl bg-zinc-900 p-5 text-white sm:p-6">
        <p className="text-sm text-zinc-400">Planning estimate for Norwood {stage.id}</p>
        <p className="mt-1 font-display text-4xl sm:text-5xl">
          {fmt(min)}–{fmt(max)}
          {plus} <span className="text-2xl text-zinc-400 sm:text-3xl">grafts</span>
        </p>
        <p className="mt-2 text-sm text-zinc-300">
          ≈ {fmt(min * 2)}–{fmt(max * 2)}
          {plus} hairs (a graft averages ~2 hairs)
        </p>

        <div className="mt-5">
          <div className="flex items-baseline justify-between text-xs text-zinc-400">
            <span>Share of a typical lifetime donor supply (~6,000–7,000 grafts)</span>
            <span className="font-semibold text-zinc-200">{donorLabel}</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300 transition-all duration-500"
              style={{ width: `${donorMaxPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Harvested follicles don&apos;t grow back — this is a lifetime budget. {sessions}
            {exceedsSupply &&
              " An estimate this size approaches or exceeds a typical donor supply: full, uniform coverage usually isn't achievable, and realistic plans prioritize the hairline and frontal zone."}
          </p>
        </div>
      </div>

      {/* Cost */}
      <div className="mt-5 overflow-x-auto rounded-2xl border border-zinc-200">
        <table className="w-full min-w-[20rem] text-left text-sm">
          <caption className="sr-only">
            Estimated cost of {fmt(min)}–{fmt(max)} grafts by market
          </caption>
          <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-3 font-semibold sm:px-4">Market</th>
              <th className="px-3 py-3 font-semibold sm:px-4">
                Cost of {fmt(min)}–{fmt(max)}
                {plus} grafts
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-700">
            {MARKETS.map((m, i) => (
              <tr key={m.label} className={i % 2 ? "bg-zinc-50/50" : undefined}>
                <td className="px-3 py-3 font-medium text-zinc-900 sm:px-4">{m.label}</td>
                <td className="px-3 py-3 sm:px-4">
                  {"flat" in m
                    ? `${m.flat} (${m.note})`
                    : `${m.currency}${fmt(roundTo(min * m.perGraft[0], 100))}–${m.currency}${fmt(
                        roundTo(max * m.perGraft[1], 100),
                      )}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
        Cost rows are arithmetic on published per-graft rates — real quotes depend on the clinic,
        not the calculator. Turkish packages are flat-priced up to a graft cap, which is why they
        barely move with your count.
      </p>

      {/* Stage-specific honest note */}
      {Number(stage.id) <= 3 ? (
        <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-zinc-700">
          At Norwood 2–3, surgery often isn&apos;t the first move: stabilizing loss with
          medication first can shrink — or postpone — the graft count entirely.{" "}
          <Link
            href="/guides/norwood-3-do-i-need-a-transplant"
            className="font-medium underline underline-offset-2"
          >
            Why &quot;medication first&quot; is the common advice at this stage →
          </Link>
        </p>
      ) : Number(stage.id) >= 6 ? (
        <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-zinc-700">
          A restoration this size can consume most of a lifetime donor supply. The plan — and who
          actually performs it — matters more than the price.{" "}
          <Link
            href="/clinics/who-performs-your-surgery"
            className="font-medium underline underline-offset-2"
          >
            What to ask before you commit →
          </Link>
        </p>
      ) : null}

      {/* CTA into the funnel */}
      <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl bg-zinc-100 p-4 sm:flex-row sm:items-center">
        <p className="text-sm text-zinc-700">
          This is a stage-table range. Photos narrow it to <em>your</em> head — free, in about two
          minutes.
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
