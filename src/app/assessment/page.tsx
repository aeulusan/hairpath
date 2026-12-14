import AssessmentWizard from "@/components/AssessmentWizard";
import { BRAND } from "@/config/brand";
import Link from "next/link";

export const metadata = {
  title: `Free Hair Loss Assessment — ${BRAND.name}`,
  description:
    "Answer a few questions and take guided photos for an educational AI estimate of your Norwood stage and graft range. Free, two minutes, no account.",
  alternates: { canonical: "https://www.hairpath.io/assessment" },
};

export default function AssessmentPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <AssessmentWizard />
      </main>
    </div>
  );
}
