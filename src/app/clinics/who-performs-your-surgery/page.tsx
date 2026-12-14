import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import Link from "next/link";

export const metadata = {
  title: `Who actually performs your hair transplant? — ${BRAND.name}`,
  description:
    "Surgeon-performed, surgeon-led team, or technician-performed: what each care model means, what typically happens in each step of an FUE/DHI procedure, and the exact questions to ask any clinic.",
  alternates: { canonical: "https://www.hairpath.io/clinics/who-performs-your-surgery" },
};

// Educational explainer for the most-discussed question in hair-transplant
// communities. Same posture as everything else on the site: definitions and
// questions, never verdicts; community claims stay attributed on clinic pages.

export default function WhoPerformsPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
        <Link href="/clinics" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">
          ← All clinics
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="font-display text-4xl text-zinc-950">
          Who actually performs your hair transplant?
        </h1>
        <p className="mt-3 text-zinc-600">
          It&apos;s the most argued-about question in every hair-loss community, and the one
          clinics are least specific about. This page explains the different care models in
          neutral terms and gives you the exact questions to ask — it does not rank clinics or
          tell you which model to choose.
        </p>

        <Section title="Why this question matters">
          <p>
            &quot;A hair transplant&quot; is not one action. It&apos;s a chain of steps —
            designing the hairline, administering anesthesia, extracting grafts, creating
            recipient sites (&quot;channels&quot;), and implanting grafts — performed over many
            hours. At different clinics, different people hold the instrument at each step: the
            surgeon, other doctors, or trained technicians. Clinics with team models argue that
            specialized, high-volume technician teams produce consistent results at lower cost;
            patient communities often argue that the surgeon&apos;s hands on the critical steps
            is what you&apos;re paying for. Both camps are easy to find in public discussion. The
            only universally bad outcome is <em>not knowing which one you booked</em>.
          </p>
        </Section>

        <Section title="The three care models">
          <ul className="list-disc space-y-3 pl-5">
            <li>
              <strong>Surgeon-performed</strong> — the clinic states a doctor performs every
              surgical step, including extraction and implantation. Typically boutique clinics
              with few patients per day and higher prices.
            </li>
            <li>
              <strong>Surgeon-led team</strong> — the most common model among high-volume
              clinics: a doctor typically designs the hairline and performs some critical steps
              (often channel opening), while technicians perform extraction and/or implantation
              under supervision. The word &quot;supervision&quot; can mean anything from
              in-the-room to in-the-building — worth asking.
            </li>
            <li>
              <strong>Technician-performed</strong> — technicians perform most or all surgical
              steps. Few clinics describe themselves this way; the label mostly appears in
              patient reports. Regulations on what non-doctors may do differ by country, and we
              make no claim about any specific clinic&apos;s compliance.
            </li>
          </ul>
        </Section>

        <Section title="Questions to ask any clinic — in writing">
          <ol className="list-decimal space-y-2 pl-5">
            <li>Who designs the hairline — and will that person be present on surgery day?</li>
            <li>Who performs the extraction? A doctor, or technicians?</li>
            <li>Who creates the recipient sites/channels?</li>
            <li>Who implants the grafts?</li>
            <li>How many procedures run at the clinic on my surgery day?</li>
            <li>
              If the named surgeon is unavailable on the day, what happens — reschedule, or a
              different team?
            </li>
            <li>Can I have the answers to these questions in my contract?</li>
          </ol>
          <p>
            A clinic with a clear, consistent answer to all seven is telling you something. So is
            a clinic that won&apos;t answer in writing.
          </p>
        </Section>

        <Section title="How we report this">
          <p>
            On our{" "}
            <Link href="/clinics" className="text-emerald-700 underline">
              clinic research pages
            </Link>
            , the care model shown is <em>as stated by each clinic</em> on its own website, with
            a source note — it is a claim we relay, not a fact we&apos;ve verified. Where public
            discussion addresses who actually performs surgery at a specific clinic, it appears
            in that clinic&apos;s research summary as attributed quotes from the original
            sources, including when the sources disagree with the clinic&apos;s own description.
            We don&apos;t resolve those disagreements; we show you both and link the sources.{" "}
            <Link href="/clinics/methodology" className="text-emerald-700 underline">
              Read the full methodology
            </Link>
            .
          </p>
        </Section>

        <section className="mt-10 rounded-3xl bg-zinc-900 p-6 text-center text-white">
          <h2 className="text-xl font-semibold">Not sure surgery is even the right step?</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-300">
            Start with where you stand — free, honest, and the answer is the same whether or not
            you ever get surgery.
          </p>
          <Link
            href="/assessment?src=who_performs"
            className="mt-4 inline-block rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400"
          >
            Get your free AI assessment →
          </Link>
        </section>

        <p className="mt-8 text-xs leading-relaxed text-zinc-500">
          Educational information, not medical advice and not a review or ranking of any clinic.
          Care-model descriptions are general; verify any specific clinic&apos;s practices
          directly with the clinic.
        </p>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <section className="mt-8 space-y-3 text-zinc-700">
        <h2 className="text-xl font-semibold text-zinc-900">{title}</h2>
        {children}
      </section>
    </Reveal>
  );
}
