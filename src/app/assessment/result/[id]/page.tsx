import ResultView from "@/components/ResultView";
import { BRAND } from "@/config/brand";
import { getAssessment } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = getAssessment(id);
  if (!row) notFound();

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {BRAND.name}
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <ResultView
          firstName={row.name.split(" ")[0]}
          aiStatus={row.ai_status}
          result={row.ai_result}
          consentClinicSharing={row.consent_clinic_sharing}
        />
      </main>
    </div>
  );
}
