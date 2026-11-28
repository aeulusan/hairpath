"use client";

import PhotoCapture, { PhotoMap } from "@/components/PhotoCapture";
import { Contact, contactSchema, Intake, intakeSchema, PHOTO_ANGLES } from "@/lib/types";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type Step = "intake" | "photos" | "contact";
const STEPS: Step[] = ["intake", "photos", "contact"];
const STEP_LABELS: Record<Step, string> = {
  intake: "About you",
  photos: "Photos",
  contact: "Your result",
};

export default function AssessmentWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("intake");
  const [intake, setIntake] = useState<Partial<Intake>>({
    medsTried: [],
    familyHistory: false,
    priorTransplant: false,
    notes: "",
  });
  const [photos, setPhotos] = useState<PhotoMap>({});
  const [contact, setContact] = useState({
    name: "",
    email: "",
    phone: "",
    country: "",
    consentProcessing: false,
    consentEducational: false,
    consentClinicSharing: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const intakeValid = useMemo(() => intakeSchema.safeParse(intake).success, [intake]);
  const photosValid = useMemo(
    () => PHOTO_ANGLES.filter((a) => a.required).every((a) => photos[a.key]),
    [photos],
  );
  const contactParsed = useMemo(() => contactSchema.safeParse(contact), [contact]);

  async function submit() {
    if (!contactParsed.success) return;
    setSubmitting(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("intake", JSON.stringify(intakeSchema.parse(intake)));
      form.set("contact", JSON.stringify(contactParsed.data satisfies Contact));
      for (const angle of PHOTO_ANGLES) {
        const photo = photos[angle.key];
        if (photo) form.set(`photo_${angle.key}`, photo.file, `${angle.key}.jpg`);
      }
      const res = await fetch("/api/assessments", { method: "POST", body: form });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed (${res.status})`);
      }
      const { id } = (await res.json()) as { id: string };
      router.push(`/assessment/result/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <ol className="mb-8 flex gap-2">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={`flex-1 rounded-full px-3 py-1.5 text-center text-xs font-medium ${
              s === step
                ? "bg-emerald-600 text-white"
                : STEPS.indexOf(step) > i
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-zinc-100 text-zinc-500"
            }`}
          >
            {i + 1}. {STEP_LABELS[s]}
          </li>
        ))}
      </ol>

      <div className="relative mb-8 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
          animate={{ width: `${((STEPS.indexOf(step) + 1) / STEPS.length) * 100}%` }}
          transition={{ type: "spring", stiffness: 160, damping: 24 }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -32 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
      {step === "intake" && (
        <IntakeStep
          intake={intake}
          onChange={setIntake}
          onNext={() => setStep("photos")}
          valid={intakeValid}
        />
      )}

      {step === "photos" && (
        <section>
          <h2 className="font-display text-3xl text-zinc-950">Add your photos</h2>
          <p className="mt-1 mb-6 text-sm text-zinc-500">
            Clear photos are what make the estimate accurate. Push hair back, use
            bright even light, and ask someone to help with the back of your head.
          </p>
          <PhotoCapture
            photos={photos}
            onChange={(angle, photo) =>
              setPhotos((prev) => ({ ...prev, [angle]: photo ?? undefined }))
            }
          />
          <NavButtons
            onBack={() => setStep("intake")}
            onNext={() => setStep("contact")}
            nextDisabled={!photosValid}
            nextLabel={photosValid ? "Continue" : "Add the 3 required photos"}
          />
        </section>
      )}

      {step === "contact" && (
        <section>
          <h2 className="font-display text-3xl text-zinc-950">Get your result</h2>
          <p className="mt-1 mb-6 text-sm text-zinc-500">
            Your photos are analyzed by AI — the estimate arrives in about half a
            minute.
          </p>
          <div className="space-y-4">
            <Field label="Name" required>
              <input
                className={inputCls}
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
                autoComplete="name"
              />
            </Field>
            <Field label="Email" required>
              <input
                type="email"
                className={inputCls}
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                autoComplete="email"
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Phone / WhatsApp">
                <input
                  className={inputCls}
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                  autoComplete="tel"
                />
              </Field>
              <Field label="Country">
                <input
                  className={inputCls}
                  value={contact.country}
                  onChange={(e) => setContact({ ...contact, country: e.target.value })}
                  autoComplete="country-name"
                />
              </Field>
            </div>

            <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <Consent
                checked={contact.consentProcessing}
                onChange={(v) => setContact({ ...contact, consentProcessing: v })}
                required
                text="I consent to my photos and the information I provided being analyzed by an AI system to generate an educational hair-loss estimate."
              />
              <Consent
                checked={contact.consentEducational}
                onChange={(v) => setContact({ ...contact, consentEducational: v })}
                required
                text="I understand this estimate is educational only — not a diagnosis or medical advice — and that any treatment decision requires assessment by a licensed doctor."
              />
              <Consent
                checked={contact.consentClinicSharing}
                onChange={(v) => setContact({ ...contact, consentClinicSharing: v })}
                text="Share my case (photos, answers, and estimate) with verified partner clinics so they can contact me with a doctor-reviewed plan and quote. Optional."
              />
            </div>
          </div>

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

          <NavButtons
            onBack={() => setStep("photos")}
            onNext={submit}
            nextDisabled={!contactParsed.success || submitting}
            nextLabel={submitting ? "Analyzing your photos…" : "Get my estimate"}
          />
        </section>
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none";

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-zinc-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  );
}

function Consent({
  checked,
  onChange,
  text,
  required,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  text: string;
  required?: boolean;
}) {
  return (
    <label className="flex items-start gap-3 text-sm text-zinc-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-emerald-600"
      />
      <span>
        {text}
        {required && <span className="text-red-500"> *</span>}
      </span>
    </label>
  );
}

function NavButtons({
  onBack,
  onNext,
  nextDisabled,
  nextLabel = "Continue",
}: {
  onBack?: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="mt-8 flex items-center justify-between">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-medium text-zinc-500 hover:text-zinc-800"
        >
          ← Back
        </button>
      ) : (
        <span />
      )}
      <motion.button
        type="button"
        whileHover={nextDisabled ? {} : { scale: 1.03 }}
        whileTap={nextDisabled ? {} : { scale: 0.96 }}
        onClick={onNext}
        disabled={nextDisabled}
        className="rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:shadow-none"
      >
        {nextLabel}
      </motion.button>
    </div>
  );
}

function IntakeStep({
  intake,
  onChange,
  onNext,
  valid,
}: {
  intake: Partial<Intake>;
  onChange: (i: Partial<Intake>) => void;
  onNext: () => void;
  valid: boolean;
}) {
  return (
    <section>
      <h2 className="font-display text-3xl text-zinc-950">About your hair loss</h2>
      <p className="mt-1 mb-6 text-sm text-zinc-500">
        Takes about a minute. Honest answers make the estimate useful.
      </p>
      <div className="space-y-5">
        <Choice
          label="Age"
          options={["18-24", "25-34", "35-44", "45-54", "55+"]}
          value={intake.ageBand}
          onSelect={(v) => onChange({ ...intake, ageBand: v as Intake["ageBand"] })}
        />
        <Choice
          label="Sex"
          options={["male", "female"]}
          value={intake.sex}
          onSelect={(v) => onChange({ ...intake, sex: v as Intake["sex"] })}
        />
        <Choice
          label="How long have you been losing hair?"
          options={["<1y", "1-3y", "3-10y", ">10y"]}
          value={intake.lossDuration}
          onSelect={(v) =>
            onChange({ ...intake, lossDuration: v as Intake["lossDuration"] })
          }
        />
        <Choice
          label="Medications tried (select all that apply)"
          options={["finasteride", "minoxidil", "dutasteride", "other", "none"]}
          multi
          values={intake.medsTried ?? []}
          onToggle={(v) => {
            const current = new Set(intake.medsTried ?? []);
            if (current.has(v as Intake["medsTried"][number])) {
              current.delete(v as Intake["medsTried"][number]);
            } else {
              if (v === "none") current.clear();
              else current.delete("none");
              current.add(v as Intake["medsTried"][number]);
            }
            onChange({ ...intake, medsTried: [...current] });
          }}
        />
        <Choice
          label="Family history of pattern hair loss?"
          options={["yes", "no"]}
          value={
            intake.familyHistory === undefined
              ? undefined
              : intake.familyHistory
                ? "yes"
                : "no"
          }
          onSelect={(v) => onChange({ ...intake, familyHistory: v === "yes" })}
        />
        <Choice
          label="Had a hair transplant before?"
          options={["yes", "no"]}
          value={intake.priorTransplant ? "yes" : "no"}
          onSelect={(v) => onChange({ ...intake, priorTransplant: v === "yes" })}
        />
        <Choice
          label="Budget (USD)"
          options={["<3000", "3000-6000", "6000-10000", ">10000", "unsure"]}
          value={intake.budgetBandUsd}
          onSelect={(v) =>
            onChange({ ...intake, budgetBandUsd: v as Intake["budgetBandUsd"] })
          }
        />
        <Choice
          label="When would you consider treatment?"
          options={["asap", "3m", "6m", "12m", "researching"]}
          optionLabels={{
            asap: "As soon as possible",
            "3m": "Within 3 months",
            "6m": "Within 6 months",
            "12m": "Within a year",
            researching: "Just researching",
          }}
          value={intake.travelWindow}
          onSelect={(v) =>
            onChange({ ...intake, travelWindow: v as Intake["travelWindow"] })
          }
        />
        <Field label="Anything else we should know?">
          <textarea
            className={inputCls}
            rows={3}
            value={intake.notes ?? ""}
            onChange={(e) => onChange({ ...intake, notes: e.target.value })}
            placeholder="Scalp conditions, medications, previous treatments…"
          />
        </Field>
      </div>
      <NavButtons onNext={onNext} nextDisabled={!valid} />
    </section>
  );
}

function Choice({
  label,
  options,
  optionLabels,
  value,
  values,
  multi,
  onSelect,
  onToggle,
}: {
  label: string;
  options: string[];
  optionLabels?: Record<string, string>;
  value?: string;
  values?: string[];
  multi?: boolean;
  onSelect?: (v: string) => void;
  onToggle?: (v: string) => void;
}) {
  return (
    <div>
      <span className="mb-2 block text-sm font-medium text-zinc-700">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = multi ? values?.includes(opt) : value === opt;
          return (
            <motion.button
              key={opt}
              type="button"
              whileTap={{ scale: 0.92 }}
              animate={selected ? { scale: [1, 1.06, 1] } : {}}
              transition={{ duration: 0.25 }}
              onClick={() => (multi ? onToggle?.(opt) : onSelect?.(opt))}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                selected
                  ? "border-emerald-600 bg-emerald-50 font-medium text-emerald-800"
                  : "border-zinc-300 text-zinc-600 hover:border-zinc-400"
              }`}
            >
              {optionLabels?.[opt] ?? opt}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
