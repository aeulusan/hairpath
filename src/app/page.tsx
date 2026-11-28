import { BRAND } from "@/config/brand";
import Link from "next/link";

const STEPS = [
  {
    title: "Answer a few questions",
    body: "Age, how long you've been losing hair, what you've tried. One minute, no account needed.",
  },
  {
    title: "Add photos of your hair",
    body: "Guided angles — hairline, crown, and donor area. Photos are processed only with your consent.",
  },
  {
    title: "Get an honest estimate",
    body: "Your estimated stage, a realistic graft range, and whether surgery is even the right next step.",
  },
] as const;

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">{BRAND.name}</span>
        <Link
          href="/assessment"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Start free assessment
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        <section className="py-16 text-center sm:py-24">
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
            Find out where your hair loss really stands — before any clinic
            pitches you.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-zinc-600">
            Upload a few photos and get an educational estimate of your stage,
            graft range, and options. If surgery isn&apos;t the right next step,
            we&apos;ll say so.
          </p>
          <Link
            href="/assessment"
            className="mt-8 inline-block rounded-lg bg-emerald-600 px-6 py-3 text-base font-semibold text-white hover:bg-emerald-700"
          >
            Start free assessment →
          </Link>
          <p className="mt-3 text-sm text-zinc-500">
            Free · ~2 minutes · Your photos are never shared without your
            consent
          </p>
        </section>

        <section className="grid gap-6 pb-16 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="rounded-2xl border border-zinc-200 p-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                {i + 1}
              </span>
              <h2 className="mt-4 font-semibold text-zinc-900">{step.title}</h2>
              <p className="mt-1.5 text-sm text-zinc-600">{step.body}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl bg-zinc-50 p-8 pb-10 text-center">
          <h2 className="text-2xl font-semibold text-zinc-900">
            Built to be honest, not to sell you surgery
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-zinc-600">
            Clinics have an incentive to quote high and operate early. Our
            assessment is calibrated to tell you when medication should come
            first, when photos aren&apos;t good enough to judge, and when a
            transplant genuinely makes sense. If you choose, we connect you with
            verified clinics — ones we&apos;ve vetted for surgeon involvement,
            licensing, and aftercare.
          </p>
        </section>
      </main>

      <footer className="mx-auto mt-16 max-w-5xl border-t border-zinc-200 px-6 py-8 text-xs text-zinc-500">
        <p>
          {BRAND.name} provides educational information only — not medical
          advice, diagnosis, or treatment. Estimates are preliminary and must be
          confirmed by a licensed physician. Partner clinics may compensate{" "}
          {BRAND.name} for introductions; verification standards are applied
          independently of compensation.
        </p>
      </footer>
    </div>
  );
}
