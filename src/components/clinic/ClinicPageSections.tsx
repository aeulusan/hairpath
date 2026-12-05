"use client";

import SpotlightCard from "@/components/ui/SpotlightCard";
import { animate, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

// Animated sections for the clinic research pages, in the site's existing
// component dialect: Magic UI-style number tickers and animated chart draw,
// React Bits-style spotlight cards, the homepage's fadeUp reveals. Server
// page fetches data; these render it.

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
} as const;

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div {...fadeUp} transition={{ duration: 0.5, delay }} className={className}>
      {children}
    </motion.div>
  );
}

// ------------------------------------------------- number-ticker stats --

function Ticker({ value, prefix = "", suffix = "" }: { value: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export interface StatItem {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  /** Rendered instead of the ticker when the value isn't a single number. */
  text?: string;
}

export function CaseStatCards({ stats }: { stats: StatItem[] }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div key={s.label} {...fadeUp} transition={{ duration: 0.45, delay: i * 0.08 }}>
          <SpotlightCard className="h-full rounded-3xl border border-zinc-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-emerald-300">
            <p className="font-display text-3xl text-zinc-950">
              {s.text ?? <Ticker value={s.value} prefix={s.prefix} suffix={s.suffix} />}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{s.label}</p>
          </SpotlightCard>
        </motion.div>
      ))}
    </div>
  );
}

// ---------------------------------------------- animated mention chart --

export function MentionsChart({ data }: { data: { month: string; count: number }[] }) {
  const w = 560;
  const h = 96;
  const max = Math.max(...data.map((d) => d.count), 1);
  const step = w / Math.max(data.length - 1, 1);
  const pt = (d: { count: number }, i: number) =>
    [i * step, h - 10 - (d.count / max) * (h - 26)] as const;
  const line = data.map((d, i) => pt(d, i).map((n) => n.toFixed(1)).join(",")).join(" ");
  const area = `0,${h} ${line} ${w},${h}`;

  return (
    <Reveal>
      <div className="mt-3 rounded-3xl border border-zinc-200 bg-white p-5">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
          <defs>
            <linearGradient id="mentions-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.polygon
            points={area}
            fill="url(#mentions-fill)"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.6 }}
          />
          <motion.polyline
            points={line}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: "easeInOut" }}
          />
          {data.map((d, i) => {
            const [cx, cy] = pt(d, i);
            return (
              <motion.circle
                key={d.month}
                cx={cx.toFixed(1)}
                cy={cy.toFixed(1)}
                r="3"
                fill="#10b981"
                initial={{ opacity: 0, scale: 0 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, delay: 0.15 + (i / data.length) * 0.9 }}
              >
                <title>{`${d.month}: ${d.count}`}</title>
              </motion.circle>
            );
          })}
        </svg>
        <div className="mt-1 flex justify-between text-[10px] text-zinc-400">
          <span>{data[0]?.month}</span>
          <span>{data[data.length - 1]?.month}</span>
        </div>
      </div>
    </Reveal>
  );
}

// ------------------------------------------------------- theme cards ----

export interface ThemeCardData {
  name: string;
  synthesis: string;
  sourceCount: number;
  quotes: { text: string; href: string | null; label: string }[];
}

export function ThemeCards({ themes }: { themes: ThemeCardData[] }) {
  return (
    <div className="mt-5 space-y-4">
      {themes.map((theme, i) => (
        <motion.div key={theme.name} {...fadeUp} transition={{ duration: 0.5, delay: i * 0.07 }}>
          <SpotlightCard className="rounded-3xl border border-zinc-200 bg-white p-6 transition hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-semibold text-zinc-900">{theme.name}</h3>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs whitespace-nowrap text-zinc-500">
                {theme.sourceCount} source{theme.sourceCount === 1 ? "" : "s"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700">{theme.synthesis}</p>
            {theme.quotes.length > 0 && (
              <ul className="mt-4 space-y-2.5">
                {theme.quotes.map((quote, qi) => (
                  <li key={qi} className="border-l-2 border-emerald-300 pl-3 text-sm">
                    <span className="text-zinc-600 italic">“{quote.text}”</span>
                    {quote.href && (
                      <a
                        href={quote.href}
                        target="_blank"
                        rel="nofollow noopener"
                        className="ml-2 text-xs text-emerald-700 underline underline-offset-2"
                      >
                        {quote.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </SpotlightCard>
        </motion.div>
      ))}
    </div>
  );
}

// ----------------------------------------------------- case link rows ---

export interface CaseLinkItem {
  id: number;
  title: string;
  url: string;
  kind: string;
  meta: string;
}

const KIND_STYLES: Record<string, string> = {
  reddit: "bg-orange-50 text-orange-700",
  forum: "bg-violet-50 text-violet-700",
  youtube: "bg-red-50 text-red-700",
  news: "bg-sky-50 text-sky-700",
};

export function CaseLinkRows({ items }: { items: CaseLinkItem[] }) {
  return (
    <ul className="mt-4 divide-y divide-zinc-100 overflow-hidden rounded-3xl border border-zinc-200 bg-white">
      {items.map((c, i) => (
        <motion.li
          key={c.id}
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.35, delay: Math.min(i * 0.04, 0.4) }}
        >
          <a
            href={c.url}
            target="_blank"
            rel="nofollow noopener"
            className="group flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3.5 transition hover:bg-emerald-50/40"
          >
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${KIND_STYLES[c.kind] ?? "bg-zinc-100 text-zinc-600"}`}
            >
              {c.kind}
            </span>
            {/* On phones the title takes its own full line (two lines max) so
                graft/month meta stops crushing it to a few characters. */}
            <span className="order-last line-clamp-2 w-full min-w-0 text-sm text-zinc-800 transition group-hover:text-zinc-950 sm:order-none sm:w-auto sm:flex-1 sm:truncate">
              {c.title}
            </span>
            <span className="text-xs whitespace-nowrap text-zinc-400">{c.meta}</span>
            <span className="text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600">
              →
            </span>
          </a>
        </motion.li>
      ))}
    </ul>
  );
}
