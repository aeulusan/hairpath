import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import Link from "next/link";

export const metadata = {
  title: `About — ${BRAND.name}`,
  description: `What ${BRAND.name} is, how AI is used and where it stops, how the project is funded, and who is behind it.`,
  alternates: { canonical: "https://www.hairpath.io/about" },
};

// Trust page: mission, funding honesty, AI gates, founder conflict, right of
// reply. Written for a nervous patient first; E-E-A-T second.

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
        <Link
          href="/assessment"
          className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Free assessment
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="font-display text-5xl text-zinc-950">About {BRAND.name}</h1>

        <Reveal><section className="mt-8 space-y-4 text-zinc-700">
          <h2 className="text-xl font-semibold text-zinc-900">Our mission</h2>
          <p>
            Help people facing hair loss make an informed decision without sales pressure —
            including the decision <em>not</em> to have surgery.
          </p>
          <p>
            Most of the hair-transplant internet is built to get you to a yes: rankings that are
            ads, reviews that are marketing, consultations that are sales calls. {BRAND.name}{" "}
            starts from the other end — an honest, educational look at where you actually stand,
            and neutral research into what public sources really say about clinics. Sometimes the
            honest answer is “medication first” or “you are not a good candidate.” We say so.
          </p>
        </section></Reveal>

        <Reveal><section className="mt-8 space-y-4 text-zinc-700">
          <h2 className="text-xl font-semibold text-zinc-900">An experiment, not (yet) a business</h2>
          <p>
            {BRAND.name} is currently a free, independent experiment in what AI-assisted,
            human-accountable health guidance can look like. No clinic pays us today — not for
            placement, not for leads, not for coverage. If that ever changes, it will say so
            plainly on every affected page, and compensation will never affect research summaries
            or assessment outcomes.
          </p>
        </section></Reveal>

        <Reveal><section className="mt-8 space-y-4 text-zinc-700">
          <h2 className="text-xl font-semibold text-zinc-900">How we use AI — and where it stops</h2>
          <p>
            We use AI openly, with a human accountable at every gate:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <span className="font-medium text-zinc-900">Assessments</span> are produced by an AI
              vision model from your photos and answers. They are educational estimates, not
              diagnoses — any treatment decision requires a licensed physician’s in-person
              assessment, and we design the output to be conservative rather than encouraging.
            </li>
            <li>
              <span className="font-medium text-zinc-900">Clinic research summaries</span> are
              AI-synthesized from public sources we collect and link. The AI is required to
              attribute every statement, quote verbatim, and never state outcomes or judgments in
              its own voice — and a human reviews and approves every summary before it is
              published.
            </li>
            <li>
              <span className="font-medium text-zinc-900">What AI never does here:</span> rank
              clinics, score patients, make treatment decisions, or publish anything without
              human review.
            </li>
          </ul>
          <p>
            The full rules are in our{" "}
            <Link href="/clinics/methodology" className="text-emerald-700 underline">
              methodology
            </Link>
            . And this is an AI-native project in a second sense: most of the code was written in
            collaboration with AI, under human direction and review — the engineering story is on{" "}
            <Link href="/how-its-built" className="text-emerald-700 underline">
              How {BRAND.name} is built
            </Link>
            .
          </p>
        </section></Reveal>

        <Reveal><section className="mt-8 space-y-4 text-zinc-700">
          <h2 className="text-xl font-semibold text-zinc-900">Who is behind this — and our conflict of interest</h2>
          <p>
            {BRAND.name} is built by a small independent team. One thing you should know, because
            it matters: the founder has an ownership interest in one of the clinics listed on this
            site. We handle that the only way we think is honest — by disclosing it on that
            clinic’s page, running that clinic through exactly the same research pipeline and
            rules as every other clinic, and never letting it skip the same human review. If you
            ever see us treat that clinic differently, call us on it:{" "}
            <a href={`mailto:${BRAND.supportEmail}`} className="text-emerald-700 underline">
              {BRAND.supportEmail}
            </a>
            .
          </p>
        </section></Reveal>

        <Reveal><section className="mt-8 space-y-4 text-zinc-700">
          <h2 className="text-xl font-semibold text-zinc-900">Corrections, replies, and your data</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Clinics can respond to anything we publish about them; replies are published
              verbatim, and correction requests are reviewed by a person.
            </li>
            <li>
              Your assessment photos and answers are used only to produce your estimate and are
              never shared with any clinic without your separate, explicit consent. You can
              request deletion of your data at any time.
            </li>
          </ul>
        </section></Reveal>

        <p className="mt-10 text-sm text-zinc-500">
          Questions, corrections, or skepticism:{" "}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-emerald-700 underline">
            {BRAND.supportEmail}
          </a>
        </p>
      </main>
    </div>
  );
}
