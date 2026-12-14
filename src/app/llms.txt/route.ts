import { GUIDES } from "@/config/guides";
import { listClinics, seedClinics } from "@/lib/discover-db";

// llms.txt: a curated, plain-markdown map of the site for AI crawlers
// (https://llmstxt.org). ClaudeBot, GPTBot, and oai-searchbot already crawl
// us; this tells them what each page is instead of making them infer it.

export const revalidate = 3600;

export async function GET() {
  await seedClinics();
  const clinics = await listClinics();

  const body = `# HairPath

> Free AI hair loss assessment and neutral hair-transplant clinic research. No clinic owns the rankings; every claim is sourced, and "not a good candidate yet" is an answer we give often. Educational information only — not medical advice.

Key facts: the assessment is free, anonymous-first, and photo-based (Norwood stage + graft range in ~2 minutes). Clinic research summarizes public discussion (Reddit, forums, YouTube, news) with every source linked. Guides are medically reviewed; the reviewer's founder affiliation is disclosed on every page where her name appears.

## Tools

- [Hair graft calculator](https://www.hairpath.io/tools/graft-calculator): Interactive estimator — Norwood stage + hair caliber in, sourced graft range, hair count, lifetime donor-budget share, and cost per country out.
- [What's my Norwood?](https://www.hairpath.io/tools/whats-my-norwood): Visual Norwood-scale self-check — pick the closest pattern, get an honest read per stage, including "do nothing yet."
- [Free AI assessment](https://www.hairpath.io/assessment): Photo-based Norwood stage and graft-range estimate.

## Guides

${GUIDES.map(
  (g) =>
    `- [${g.title}](https://www.hairpath.io/guides/${g.slug}): ${g.description} (updated ${g.updatedAt})`,
).join("\n")}

## Clinic research

- [Clinic research index](https://www.hairpath.io/clinics): What public sources say about hair-transplant clinics, summarized neutrally.
- [Documented cases](https://www.hairpath.io/cases): Index of patient-posted result threads — grafts, technique, follow-up, stated price — every case linking its original post.
- [Methodology](https://www.hairpath.io/clinics/methodology): How sources are collected and summarized, independent of compensation.
- [Who performs your surgery?](https://www.hairpath.io/clinics/who-performs-your-surgery): The question that matters more than the brand on the door.
${clinics.map((c) => `- [${c.name}](https://www.hairpath.io/clinics/${c.slug}): Public-discussion summary for ${c.name}.`).join("\n")}

## About

- [About HairPath](https://www.hairpath.io/about): Who runs this, how it makes money, and the founder-affiliation disclosure.
- [How it's built](https://www.hairpath.io/how-its-built): The AI engineering behind the site.
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
