import Reveal from "@/components/ui/Reveal";
import { BRAND } from "@/config/brand";
import Link from "next/link";

export const metadata = {
  title: `How ${BRAND.name} is built — AI-native engineering`,
  description:
    "The engineering story: an AI-native build process, two carefully-bounded AI features, local observability, and compliance designed in from the start.",
  alternates: { canonical: "https://www.hairpath.io/how-its-built" },
};

// The colophon: written for a technical reader (hiring managers included).
// Patients get /about; this page is where the AI-native story lives in depth.

export default function HowItsBuiltPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
        <Link href="/about" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">
          About
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="font-display text-5xl text-zinc-950">How {BRAND.name} is built</h1>
        <p className="mt-3 text-zinc-600">
          {BRAND.name} is an AI-native project twice over: AI is in the product, and AI built
          most of the product — directed, reviewed, and corrected by a human. This page is the
          honest engineering story, for anyone who wants to look under the hood.
        </p>

        <Section title="Built with AI, accountable to a human">
          <p>
            The codebase is developed in close collaboration with Claude: the founder sets
            direction, makes the product and compliance calls, and reviews every change; the AI
            writes, tests, and debugs the implementation. Features on this site — the assessment
            funnel, the research pipeline, the observability layer — went from idea to tested,
            committed code in hours, not weeks. The same accountability rule that governs the
            product governs the process: AI proposes, a human approves.
          </p>
        </Section>

        <Section title="AI in the product: two bounded features, not an agent">
          <p>
            There are exactly two AI call sites, and both are single structured calls — a
            deliberate architecture choice. No agent loops, no framework, no AI deciding what to
            do next. In a medical-adjacent product, bounded and auditable beats autonomous:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong>Vision assessment</strong> — Claude&apos;s vision model reads intake answers
              plus four photos and must respond through a strict JSON schema (candidacy enum,
              graft range, observations, confidence). The schema is enforced by the API, then
              re-validated in code with zod. The prompt is engineered to be conservative: bad
              photos return &quot;insufficient photos&quot;, young patients get &quot;medication
              first&quot; — the model is rewarded for honesty, not for selling surgery.
            </li>
            <li>
              <strong>Clinic research synthesis</strong> — a retrieval pipeline (news, YouTube,
              Reddit via a licensed search index, permissioned forums) feeds public sources into
              a summarizer bound by hard rules: attribute every statement, quote verbatim with
              source links, negative themes need two independent sources, never judge in its own
              voice. Grounded generation over our own corpus — RAG without the vector database a
              corpus this size doesn&apos;t need. Code then mechanically enforces what prompts
              can&apos;t guarantee: quote lengths clipped, source IDs validated, theme counts
              capped.
            </li>
          </ul>
          <p className="mt-3">
            A third, quieter AI pass extracts structured facts (graft counts, techniques,
            follow-up months) from patient-posted threads — instructed to return null over
            guessing — powering attribute-matched &quot;similar cases&quot; on assessment
            results. Attribute matching, never image similarity: face embeddings are biometric
            data, and we simply refuse to process any.
          </p>
        </Section>

        <Section title="Humans gate every exit">
          <ul className="list-disc space-y-2 pl-5">
            <li>Assessments ship as educational estimates; treatment decisions require a licensed physician.</li>
            <li>Research summaries generate as drafts; a human reviews and approves each one before it publishes.</li>
            <li>Leads are never forwarded to any clinic without the patient&apos;s separate, explicit consent.</li>
            <li>The AI never ranks clinics, scores patients, or publishes unreviewed.</li>
          </ul>
        </Section>

        <Section title="Observability, built in-house on purpose">
          <p>
            Every AI call is traced — model, prompt version, token usage, cost, latency, stop
            reason, and the full raw response — into our own database rather than a third-party
            observability SaaS, because traces contain health data and health data does not
            leave our infrastructure. Prompt versions are recorded with every output, so any
            published summary is traceable to the exact prompt that produced it. The trace log
            has already paid for itself: it diagnosed a token-budget truncation bug in two
            queries. Next on the roadmap it becomes the substrate for a doctor-labeled eval set.
          </p>
        </Section>

        <Section title="Compliance as architecture, not paperwork">
          <p>
            The legal posture is designed into the system: educational-estimate framing keeps
            the product out of diagnosis territory; consent for clinic sharing is a separate,
            optional checkbox whose absence hard-blocks forwarding; photos are stripped of EXIF
            on-device and stored outside the web root; clinic pages state facts only as sourced
            claims (&quot;as stated by the clinic&quot;) or attributed community discussion, with
            a verbatim right of reply. Built to the strictest state health-data standard rather
            than the loosest.
          </p>
        </Section>

        <Section title="The stack, plainly">
          <p>
            Next.js 15 + TypeScript + Tailwind, SQLite behind a thin DAO layer, photos on
            disk behind a storage interface — deliberately boring, with each piece chosen so the
            production swap (Postgres, object storage) touches three files, not thirty. The
            Anthropic SDK is called directly: with two call sites, a framework would add
            abstraction without adding value.
          </p>
        </Section>

        <p className="mt-10 text-sm text-zinc-500">
          Questions about the engineering:{" "}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-emerald-700 underline">
            {BRAND.supportEmail}
          </a>{" "}
          · <Link href="/about" className="underline">About the project</Link> ·{" "}
          <Link href="/clinics/methodology" className="underline">Research methodology</Link>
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
