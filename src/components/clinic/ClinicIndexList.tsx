"use client";

import { motion } from "motion/react";
import Link from "next/link";

export interface IndexRow {
  id: number;
  slug: string;
  name: string;
  location: string;
  founderAffiliated: boolean;
  rising: boolean;
  recent: number;
  total: number;
  published: boolean;
}

// Animated clinic list for the index: staggered slide-in rows with a hover
// highlight, same motion dialect as the rest of the site.
export default function ClinicIndexList({ rows }: { rows: IndexRow[] }) {
  return (
    <div className="mt-3 divide-y divide-zinc-100 overflow-hidden rounded-3xl border border-zinc-200 bg-white">
      {rows.map((row, i) => (
        <motion.div
          key={row.id}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, delay: Math.min(i * 0.05, 0.45) }}
        >
          <Link
            href={`/clinics/${row.slug}`}
            className="group flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-emerald-50/40"
          >
            <div className="min-w-0">
              <span className="font-semibold text-zinc-900 transition group-hover:text-zinc-950">
                {row.name}
              </span>
              {row.location && <span className="ml-2 text-sm text-zinc-500">{row.location}</span>}
            </div>
            {row.founderAffiliated && (
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800">
                founder-affiliated
              </span>
            )}
            {row.rising && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                ↑ rising
              </span>
            )}
            <span className="ml-auto text-sm text-zinc-500">
              {row.recent > 0 && (
                <span className="font-medium text-zinc-700">{row.recent} recent · </span>
              )}
              {row.total} source{row.total === 1 ? "" : "s"}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                row.published ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {row.published ? "summary available" : "research in progress"}
            </span>
            <span className="text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600">
              →
            </span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
