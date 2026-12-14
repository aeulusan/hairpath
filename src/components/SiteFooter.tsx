import { BRAND } from "@/config/brand";
import Link from "next/link";

// Global footer: the medical/educational disclaimer belongs on every page,
// not just the homepage — rendered from the root layout.

export default function SiteFooter() {
  return (
    <footer className="mx-auto mt-10 max-w-6xl border-t border-zinc-200 px-6 py-8 text-xs leading-relaxed text-zinc-500">
      <p>
        {BRAND.name} provides educational information only — not medical advice, diagnosis, or
        treatment. We do not recommend any treatment, procedure, or medication; never start or
        stop a medication without consulting a licensed physician, and any estimate here must be
        confirmed by one. Partner clinics may compensate {BRAND.name} for introductions;
        verification standards and research summaries are applied independently of compensation.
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
        <Link href="/guides" className="underline">
          Guides
        </Link>{" "}
        ·{" "}
        <Link href="/tools/graft-calculator" className="underline">
          Graft calculator
        </Link>{" "}
        ·{" "}
        <Link href="/tools/whats-my-norwood" className="underline">
          What&apos;s my Norwood?
        </Link>{" "}
        ·{" "}
        <Link href="/cases" className="underline">
          Documented cases
        </Link>{" "}
        ·{" "}
        <Link href="/clinics/methodology" className="underline">
          Methodology
        </Link>{" "}
        ·{" "}
        <Link href="/clinics/who-performs-your-surgery" className="underline">
          Who performs your surgery?
        </Link>{" "}
        ·{" "}
        <a href={`mailto:${BRAND.supportEmail}`} className="underline">
          {BRAND.supportEmail}
        </a>
      </p>
    </footer>
  );
}
