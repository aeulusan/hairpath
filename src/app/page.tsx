"use client";

import BorderBeam from "@/components/ui/BorderBeam";
import DotPattern from "@/components/ui/DotPattern";
import HairPathLines from "@/components/ui/HairPathLines";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { BRAND } from "@/config/brand";
import { motion } from "motion/react";
import Link from "next/link";

const STEPS = [
  {
    title: "Answer a few questions",
    body: "Age, how long you've been losing hair, what you've tried. One minute, no account needed.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
        <path strokeLinecap="round" d="M8 10h8M8 14h5" />
        <path d="M21 12a9 9 0 1 1-4.3-7.66L21 3l-.9 4.05A8.96 8.96 0 0 1 21 12Z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "Take live photos, guided",
    body: "Use your phone or laptop camera with on-screen guides for each angle — hairline, crown, donor area.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
        <path d="M4 8h2.2l1.4-2h8.8l1.4 2H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
        <circle cx="12" cy="13" r="3.4" />
      </svg>
    ),
  },
  {
    title: "Get an honest estimate",
    body: "Your estimated stage, a realistic graft range, and whether surgery is even the right next step.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
      </svg>
    ),
  },
] as const;

const CRITERIA = [
  "Surgeon performs, not just technicians",
  "Licensed & inspected facilities",
  "Transparent graft counts",
  "Real complication policy",
  "Aftercare that follows you home",
  "No pressure sales tactics",
];

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
};

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/40 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold tracking-tight">{BRAND.name}</span>
          <div className="flex items-center gap-5">
            <Link
              href="/clinics"
              className="text-sm font-medium text-zinc-600 transition hover:text-zinc-900"
            >
              Clinic research
            </Link>
            <Link
              href="/about"
              className="text-sm font-medium text-zinc-600 transition hover:text-zinc-900"
            >
              About
            </Link>
            <Link
              href="/how-its-built"
              className="hidden text-sm font-medium text-zinc-600 transition hover:text-zinc-900 sm:block"
            >
              How it&apos;s built
            </Link>
            <Link
              href="/assessment"
              className="rounded-full bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:scale-[1.03] hover:bg-emerald-700 active:scale-95"
            >
              Start free assessment
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <DotPattern className="text-zinc-300/60 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_35%,black,transparent)]" />
            <div className="absolute -top-32 right-[10%] h-96 w-96 rounded-full bg-emerald-100/50 blur-3xl" />
            <HairPathLines className="inset-x-0 bottom-0 h-[72%] w-full opacity-70 [mask-image:linear-gradient(to_top,black_60%,transparent)]" />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-36 pb-20 lg:grid-cols-[1.15fr_0.85fr] lg:pt-44 lg:pb-28">
            <div>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium shadow-sm"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                <span className="animate-shiny-text bg-[linear-gradient(110deg,transparent_40%,rgba(16,185,129,0.9)_50%,transparent_60%)] bg-[length:200%_100%] bg-clip-text text-zinc-600 [-webkit-background-clip:text]">
                  Free · 2 minutes · No account
                </span>
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.08 }}
                className="font-display mt-6 text-5xl tracking-tight text-zinc-950 sm:text-7xl"
              >
                Know where your hair{" "}
                <em className="text-emerald-700">really stands</em> — before any
                clinic pitches you.
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.18 }}
                className="mt-5 max-w-xl text-lg text-zinc-600"
              >
                Take a few guided photos with your camera and get an educational
                AI estimate of your stage, graft range, and options. If surgery
                isn&apos;t the right next step, we&apos;ll say so.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.28 }}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                <Link
                  href="/assessment"
                  className="group rounded-full bg-emerald-600 px-7 py-3.5 text-base font-semibold text-white shadow-xl shadow-emerald-600/30 transition hover:scale-[1.03] hover:bg-emerald-700 active:scale-95"
                >
                  Start free assessment
                  <span className="inline-block transition-transform group-hover:translate-x-1"> →</span>
                </Link>
                <span className="text-sm text-zinc-500">
                  Photos never shared without your consent
                </span>
              </motion.div>
            </div>

            {/* Floating sample result card */}
            <motion.div
              initial={{ opacity: 0, y: 40, rotate: 2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.7, delay: 0.35 }}
              className="relative mx-auto w-full max-w-sm"
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="relative rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-2xl shadow-emerald-900/10"
              >
                <BorderBeam />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                    Sample result
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    Possibly a candidate
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-zinc-50 p-4">
                    <p className="text-xs text-zinc-500">Estimated stage</p>
                    <p className="mt-1 text-lg font-bold text-zinc-900">Norwood III</p>
                  </div>
                  <div className="rounded-2xl bg-zinc-50 p-4">
                    <p className="text-xs text-zinc-500">Graft range</p>
                    <p className="mt-1 text-lg font-bold text-zinc-900">2,000–2,800</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {[86, 62, 74].map((w, i) => (
                    <motion.div
                      key={i}
                      initial={{ width: 0 }}
                      animate={{ width: `${w}%` }}
                      transition={{ duration: 0.9, delay: 0.8 + i * 0.15 }}
                      className="h-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                    />
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                  “Donor area looks adequate. Consider stabilizing with
                  medication before a procedure…”
                </p>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-6 py-10">
          <div className="grid gap-6 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <motion.div key={step.title} {...fadeUp} transition={{ duration: 0.5, delay: i * 0.12 }}>
                <SpotlightCard className="h-full rounded-3xl border border-zinc-200 bg-white p-7 transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-900/5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    {step.icon}
                  </span>
                  <h2 className="mt-5 text-lg font-semibold text-zinc-900">{step.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">{step.body}</p>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Verification criteria marquee */}
        <section className="py-12">
          <motion.p {...fadeUp} transition={{ duration: 0.5 }} className="text-center text-sm font-medium tracking-wide text-zinc-400 uppercase">
            What “verified clinic” means to us
          </motion.p>
          <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <div className="animate-marquee flex w-max gap-4">
              {[...CRITERIA, ...CRITERIA].map((c, i) => (
                <span
                  key={i}
                  className="rounded-full border border-zinc-200 bg-white px-5 py-2.5 text-sm font-medium whitespace-nowrap text-zinc-700 shadow-sm"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Honesty section */}
        <section className="mx-auto max-w-6xl px-6 py-10">
          <motion.div
            {...fadeUp}
            transition={{ duration: 0.6 }}
            className="relative overflow-hidden rounded-3xl bg-zinc-900 px-8 py-14 text-center sm:px-14"
          >
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -top-20 left-1/4 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
              <div className="absolute -bottom-24 right-1/5 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />
            </div>
            <h2 className="font-display relative text-4xl text-white">
              Built to be <em className="text-emerald-300">honest</em>, not to sell
              you surgery
            </h2>
            <p className="relative mx-auto mt-4 max-w-2xl text-zinc-300">
              Clinics have an incentive to quote high and operate early. Our
              assessment is calibrated to tell you when medication should come
              first, when photos aren&apos;t good enough to judge, and when a
              transplant genuinely makes sense. If you choose, we connect you
              with verified clinics — vetted for surgeon involvement, licensing,
              and aftercare.
            </p>
            <Link
              href="/assessment"
              className="relative mt-8 inline-block rounded-full bg-white px-7 py-3 text-sm font-semibold text-zinc-900 transition hover:scale-[1.03] active:scale-95"
            >
              See where you stand →
            </Link>
          </motion.div>
        </section>
      </main>

      <footer className="mx-auto mt-10 max-w-6xl border-t border-zinc-200 px-6 py-8 text-xs leading-relaxed text-zinc-500">
        <p>
          {BRAND.name} provides educational information only — not medical
          advice, diagnosis, or treatment. Estimates are preliminary and must be
          confirmed by a licensed physician. Partner clinics may compensate{" "}
          {BRAND.name} for introductions; verification standards are applied
          independently of compensation.
        </p>
        <p className="mt-2">
          <Link href="/about" className="underline">
            About this project
          </Link>{" "}
          ·{" "}
          <Link href="/how-its-built" className="underline">
            How it&apos;s built
          </Link>{" "}
          ·{" "}
          <Link href="/clinics/methodology" className="underline">
            Methodology
          </Link>
        </p>
      </footer>
    </div>
  );
}
