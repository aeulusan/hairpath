"use client";

import { motion, useReducedMotion } from "motion/react";

// The brand element: flowing strands of hair that double as a winding route.
// Strands "grow" in with a draw-on animation; a dotted route line runs along
// the central strand between a start dot and a destination ring.

interface Props {
  className?: string;
  strandColor?: string;
  accentColor?: string;
}

// Hand-drawn S-curves, lower-left to upper-right. The middle one (index 3)
// carries the dotted route.
const STRANDS = [
  { d: "M -40 560 C 240 520 430 352 648 294 S 990 180 1260 150", w: 1.4, o: 0.35, dur: 2.6 },
  { d: "M -40 544 C 258 500 414 336 652 276 S 1004 168 1260 132", w: 1.1, o: 0.28, dur: 2.9 },
  { d: "M -40 574 C 230 540 442 370 640 312 S 976 196 1260 170", w: 1.8, o: 0.3, dur: 2.4 },
  { d: "M -40 552 C 250 508 424 344 646 286 S 998 174 1260 142", w: 2.2, o: 1, dur: 2.2, accent: true },
  { d: "M -40 590 C 224 556 452 388 636 328 S 968 210 1260 190", w: 1.2, o: 0.22, dur: 3.1 },
  { d: "M -40 532 C 266 492 410 322 658 266 S 1012 158 1260 118", w: 1, o: 0.2, dur: 3.3 },
  { d: "M -40 606 C 218 574 460 404 632 346 S 962 226 1260 212", w: 1.5, o: 0.16, dur: 2.8 },
];

const ROUTE_D = STRANDS[3].d;

export default function HairPathLines({
  className = "",
  strandColor = "#a1a1aa",
  accentColor = "#059669",
}: Props) {
  const reduceMotion = useReducedMotion();
  const draw = (dur: number, delay: number) =>
    reduceMotion
      ? { initial: { pathLength: 1 }, animate: { pathLength: 1 } }
      : {
          initial: { pathLength: 0 },
          animate: { pathLength: 1 },
          transition: { duration: dur, delay, ease: "easeInOut" as const },
        };

  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 620"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute ${className}`}
      fill="none"
    >
      {/* Strands */}
      {STRANDS.map((s, i) => (
        <motion.path
          key={i}
          d={s.d}
          stroke={s.accent ? accentColor : strandColor}
          strokeOpacity={s.accent ? 0.35 : s.o}
          strokeWidth={s.w}
          strokeLinecap="round"
          {...draw(s.dur, i * 0.12)}
        />
      ))}

      {/* Dotted route along the central strand. Animated via opacity, not
          pathLength — Motion's pathLength drawing overwrites stroke-dasharray,
          which would turn the dots into a solid line. */}
      <motion.path
        d={ROUTE_D}
        stroke={accentColor}
        strokeOpacity={0.9}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeDasharray="0.001 13"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: reduceMotion ? 0 : 2, duration: 1.2 }}
      />

      {/* Start dot */}
      <motion.circle
        cx={78}
        cy={538}
        r={5}
        fill={accentColor}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.9 }}
        transition={{ delay: reduceMotion ? 0 : 0.8, duration: 0.4 }}
      />

      {/* Destination ring */}
      <motion.g
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: reduceMotion ? 0 : 3.4, duration: 0.5, type: "spring", stiffness: 200, damping: 16 }}
        style={{ transformOrigin: "1100px 160px" }}
      >
        <circle cx={1100} cy={160} r={13} stroke={accentColor} strokeWidth={2.5} strokeOpacity={0.9} />
        <circle cx={1100} cy={160} r={4.5} fill={accentColor} />
      </motion.g>
    </svg>
  );
}
