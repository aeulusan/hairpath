// Top-view head diagrams for the Norwood stages, shared by the graft
// calculator and the Norwood self-check. Pure JSX — usable from server and
// client components alike. Hair is drawn as a filled head ellipse; each
// stage's bald areas are scalp-colored shapes clipped to the head.

export interface NorwoodPattern {
  id: string;
  label: string;
  desc: string;
  bald: React.ReactNode;
}

export const NORWOOD_PATTERNS: NorwoodPattern[] = [
  {
    id: "1",
    label: "Norwood 1",
    desc: "No significant recession",
    bald: null,
  },
  {
    id: "2",
    label: "Norwood 2",
    desc: "Early temple recession",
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
    bald: (
      <>
        <ellipse cx="25" cy="23" rx="14" ry="13" />
        <ellipse cx="75" cy="23" rx="14" ry="13" />
      </>
    ),
  },
  {
    id: "3V",
    label: "Norwood 3 vertex",
    desc: "Stage-3 temples plus a thinning crown",
    bald: (
      <>
        <ellipse cx="25" cy="23" rx="14" ry="13" />
        <ellipse cx="75" cy="23" rx="14" ry="13" />
        <ellipse cx="50" cy="92" rx="10" ry="8" />
      </>
    ),
  },
  {
    id: "4",
    label: "Norwood 4",
    desc: "Deeper recession plus a thinning crown",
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
    bald: <ellipse cx="50" cy="52" rx="28" ry="44" />,
  },
  {
    id: "7",
    label: "Norwood 7",
    desc: "Horseshoe pattern only",
    bald: <ellipse cx="50" cy="54" rx="33" ry="50" />,
  },
];

export function getPattern(id: string): NorwoodPattern {
  const p = NORWOOD_PATTERNS.find((s) => s.id === id);
  if (!p) throw new Error(`unknown Norwood pattern: ${id}`);
  return p;
}

export function HeadIcon({
  pattern,
  selected,
  className = "h-16 w-14",
}: {
  pattern: NorwoodPattern;
  selected: boolean;
  className?: string;
}) {
  const clipId = `head-${pattern.id}`;
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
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
        {pattern.bald}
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
