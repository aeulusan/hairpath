"use client";

import { useState } from "react";

export interface PickerClinic {
  id: number;
  name: string;
  slug: string;
  location: string;
  verified: boolean;
  hasResearch: boolean;
}

// Patient-chosen introductions. Rendered only for candidate outcomes (the
// server gates this), submission is the explicit consent event, and copy
// stays patient-initiated: "request an introduction", never "get quotes".

export default function ClinicPicker({
  assessmentId,
  clinics,
  alreadyRequested,
  needsContact,
}: {
  assessmentId: string;
  clinics: PickerClinic[];
  alreadyRequested: string[];
  /** Assessment has no contact on file — collect name + email here. */
  needsContact: boolean;
}) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(
    alreadyRequested.length > 0 ? "done" : "idle",
  );
  const [requestedNames, setRequestedNames] = useState<string[]>(alreadyRequested);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const contactOk = !needsContact || (name.trim().length > 0 && /.+@.+\..+/.test(email));

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 5) next.add(id);
      return next;
    });
  };

  const submit = async () => {
    setState("sending");
    try {
      const res = await fetch("/api/clinic-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentId,
          clinicIds: [...selected],
          ...(needsContact ? { contact: { name: name.trim(), email: email.trim() } } : {}),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setRequestedNames(clinics.filter((c) => selected.has(c.id)).map((c) => c.name));
      setState("done");
    } catch {
      setState("error");
    }
  };

  if (state === "done") {
    return (
      <section className="mt-10 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
        <h2 className="text-lg font-semibold text-zinc-900">Introduction requested</h2>
        <p className="mt-1.5 text-sm text-zinc-700">
          <span className="font-medium">{requestedNames.join(", ")}</span> will receive an
          anonymous summary of your case (no name, no contact details, no photos). Only if a
          clinic accepts the introduction does it see your photos and contact details — then it
          will reach out directly. You can withdraw at any time by emailing us.
        </p>
      </section>
    );
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold text-zinc-900">
        Want a doctor&apos;s review? You choose who sees your case.
      </h2>
      <p className="mt-1 text-sm text-zinc-500">
        Pick up to 5 clinics. Each receives an anonymous summary first — your photos and
        contact details are shared only with clinics that accept your introduction. Nothing is
        shared with anyone you don&apos;t pick. Read each clinic&apos;s research page first;
        that&apos;s what it&apos;s for.
      </p>
      <ul className="mt-4 space-y-2">
        {clinics.map((c) => (
          <li
            key={c.id}
            className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 transition ${
              selected.has(c.id) ? "border-emerald-400 bg-emerald-50/50" : "border-zinc-200"
            }`}
          >
            <label className="flex flex-1 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={selected.has(c.id)}
                onChange={() => toggle(c.id)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>
                <span className="font-medium text-zinc-900">{c.name}</span>
                {c.location && <span className="ml-2 text-sm text-zinc-500">{c.location}</span>}
                {c.verified && (
                  <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                    verified
                  </span>
                )}
              </span>
            </label>
            <a
              href={`/clinics/${c.slug}`}
              target="_blank"
              className="text-sm text-emerald-700 underline"
            >
              {c.hasResearch ? "research summary" : "sources"}
            </a>
          </li>
        ))}
      </ul>
      {needsContact && (
        <div className="mt-4 grid gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-zinc-600">Your name</label>
            <input
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-600">
              Email (clinics reply here)
            </label>
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <p className="text-xs text-zinc-500 sm:col-span-2">
            You skipped contact details earlier — they&apos;re needed now so the clinics you
            pick can actually reach you.
          </p>
        </div>
      )}
      <div className="mt-4 flex items-center gap-4">
        <button
          onClick={submit}
          disabled={selected.size === 0 || !contactOk || state === "sending"}
          className="rounded-full bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          {state === "sending"
            ? "Requesting…"
            : `Request introduction${selected.size > 1 ? "s" : ""}${selected.size > 0 ? ` (${selected.size})` : ""}`}
        </button>
        {state === "error" && (
          <p className="text-sm text-red-600">Something went wrong — please try again.</p>
        )}
      </div>
      <p className="mt-3 text-xs text-zinc-400">
        Requesting an introduction is your explicit consent to share this assessment with the
        selected clinics. Clinics do not pay to appear here; inclusion is not an endorsement.
      </p>
    </section>
  );
}
