# Discover v1 — Clinic Research Hub (Spec)

Status: draft for review · Owner: Ali · Last updated: 2026-11-28

## 1. Goal

Become the page people land on when they search "<clinic> reviews reddit", "<clinic> results", "best hair transplant clinics in Istanbul", and the source AI search engines cite for those questions — then route that intent into the assessment funnel, which produces the leads we sell.

**Success criteria (90 days after launch):**
- 30+ clinic profiles indexed; impressions growing week over week in GSC for `<clinic> + reviews/results` queries.
- Profiles cited at least once by an AI search engine (tracked manually via Perplexity/ChatGPT spot checks).
- ≥ 3% of profile visitors click into `/assessment`.
- Zero legal complaints that survive the right-of-reply process.

**Non-goals for v1:** real-time trending feed, user accounts, user-submitted reviews, comment threads, clinic self-service portal, non-hair verticals, Reddit ingestion (deferred — licensing).

## 2. User-facing surface

### Routes

| Route | Purpose |
|---|---|
| `/clinics` | Index: searchable list + "most discussed this month" ranking |
| `/clinics/[slug]` | Clinic profile (the core page) |
| `/clinics/compare/[a]-vs-[b]` | Phase 1.5 — only after profiles rank |

### Clinic profile — content blocks (top to bottom)

1. **Header**: name, city/country, techniques offered (FUE/DHI/etc.), price band if publicly known, verification status badge (`verified partner` / `not evaluated` / `evaluation in progress`) + partner disclosure line.
2. **"What the community discusses"** — the differentiator. 3–6 themes (e.g. "hairline design", "pricing transparency", "aftercare responsiveness"), each with: a one-paragraph neutral synthesis, 1–3 short attributed quotes (≤ 25 words each, linked to source), and source count ("discussed in 14 videos / 6 articles").
3. **Discussion volume sparkline** — mentions per month, last 12 months (this is the "trending" signal, per clinic).
4. **Sources list** — every video/article used, with dates and links. Transparency is the product.
5. **Clinic response** — right-of-reply section; empty state: "This clinic has not responded. Clinics can reply at <email>."
6. **CTA band** — "Not sure you're a candidate? Get a free AI assessment first" → `/assessment?src=clinic_<slug>` (ref-coded, feeds existing attribution thinking).
7. **Methodology footer** — how summaries are made, what they are not (not reviews, not endorsements, not medical advice), last-refreshed date.

### Index page

- Table/cards: clinic, city, discussion volume (30d), volume delta vs. prior 30d ("rising"), themes chips, verification status.
- "Most discussed this month" is computed from `mentions`, not editorial choice — defensible and cheap.

## 3. Data model (SQLite now; port to Postgres with the rest)

```
clinics      id, slug, name, city, country, techniques[], price_band,
             verification_status (none|in_progress|verified_partner),
             partner (bool), website, created_at

sources      id, clinic_id, kind (youtube|news|article|manual),
             url, title, author, published_at, fetched_at,
             raw_excerpt (short, for provenance), status (active|removed)

mentions     id, clinic_id, source_id, month,            -- aggregation grain
             sentiment (positive|negative|mixed|neutral) -- per-source, coarse

profiles     clinic_id, themes_json, synthesis_md, quote_json,
             generated_at, model, prompt_version,
             review_status (draft|approved|published)    -- human gate, v1
```

Rules: `raw_excerpt` ≤ 300 chars (quote, not archive). Nothing from Google reviews is stored (ToS). A `removed` source drops out of the next regeneration.

## 4. Ingestion pipeline

Weekly cron (GitHub Action or local `npm run ingest` to start — no infra until it hurts):

1. **Seed list** (manual, v1): ~30 clinics — top Istanbul names + the US clinics Americans compare them against. Stored in `data/seed-clinics.json`.
2. **YouTube Data API** (primary source): search per clinic name + "hair transplant", pull video metadata + top comments where enabled. Rich journey/vlog content, generous free quota, clean ToS.
3. **News/articles**: Google News RSS per clinic name; GDELT as backup. Fetch → readability-extract → store excerpt + link.
4. **Manual additions**: a founder can paste a URL into the seed file with a note; pipeline treats it as a source.
5. **Entity resolution**: Claude pass to confirm the content is actually about that clinic (name collisions are common) — discard ambiguous hits.
6. **Reddit** (added post-v1): official Data API via a script app (`REDDIT_CLIENT_ID`/`SECRET`), free tier; quoted-phrase search, NSFW filtered, permalink + selftext excerpt stored. Revisit commercial licensing before large-scale use.
7. **sacekimisonuclari.com** (added post-v1): Turkish SMF results forum, scraped with the owner's permission (verbal agreement with Ali, 2026-11-28 — get it in writing) on condition of visible attribution. Pipeline reads the clinic-classified board (board 25), matches thread titles to clinics with Turkish-folded alias matching, stores thread link + reply/view counts + last-post date; profile pages show a credit line.
8. **Forums** (added post-v1): Brave Search API (`BRAVE_SEARCH_API_KEY`) with site-restricted queries over hairrestorationnetwork.com, baldtruthtalk.com, forum.hairsite.com, hairlosstalk.com — licensed search results, no board scraping.

## 5. Summarization layer

One Claude call per clinic per refresh (`claude-opus-5-5`, forced tool call, zod-validated like `analysis.ts`):

- Input: all active source excerpts + metadata.
- Output: themes (name, synthesis, quotes[] with source ids, source_count), overall discussion character, confidence.
- **Hard guardrails in the prompt** (defamation posture):
  - Everything attributed: "commenters reported", "a 2025 video described" — never bare assertions in our voice.
  - No medical-outcome claims as fact; no superlatives ("best", "botched") in synthesis voice.
  - Quotes verbatim, ≤ 25 words, always linked.
  - If sources are thin (< 3), output a "limited discussion" profile instead of stretching.
  - Negative themes must cite ≥ 2 independent sources or be dropped.
- **Human gate in v1**: generated profiles land as `draft`; Ali approves in the admin before publish. Automate later once the prompt is trusted.

## 6. Legal & policy

- **Framing**: pages are "research summaries of public discussion", clearly dated, with methodology disclosure. Not reviews, not rankings by quality, not medical advice.
- **Right of reply**: standing offer on every profile; replies published verbatim (within a content policy); contact handled via email in v1.
- **Takedown process**: complaint → re-verify sources → correct or annotate within 7 days. Log everything.
- **Partner disclosure** (FTC): profiles of paying partners carry "— <Brand> receives compensation from this clinic for introductions" directly under the badge. Money never edits summaries; this sentence is the whole policy, stated publicly on the methodology page.
- **Ulusan Clinic**: if profiled, carries a founder-affiliation disclosure; if that feels unresolvable, exclude it from discover entirely (decide before launch).
- **Source compliance**: YouTube API within ToS; news via RSS + short excerpts + links; no Reddit ingestion until licensed; never store/display Google reviews.

## 7. SEO / GEO plan

- Title pattern: `"{Clinic} Hair Transplant — What People Actually Say ({Year})"`; H2s match query language ("Is {Clinic} good?", "{Clinic} prices").
- `FAQPage` + `Organization` schema; **no** star/AggregateRating markup (we are not a review site — also reduces legal surface).
- Each profile links: 2–3 related clinics (same city), the index, and the assessment CTA. Index in sitemap; ISR weekly.
- GEO: methodology page + per-page provenance is exactly what AI engines reward; add `llms.txt`; monitor citations with the GSC + manual spot-check routine from the clinic-site playbook.

## 8. Build estimate (sequenced)

| Phase | Work | Size |
|---|---|---|
| A | Schema + seed file + YouTube/news ingestion script | ~1 day |
| B | Summarization call + guardrail prompt + draft/approve in admin | ~1 day |
| C | Profile page + index page (reuse design system, Motion) | ~1 day |
| D | Methodology page, right-of-reply email flow, sitemap/schema | ~0.5 day |

Launch bar: 10 approved profiles live, then grow weekly.

## 9. Open questions (need Ali's call)

1. Ulusan in or out of discover? (Recommendation: out at launch; revisit with disclosure once the venture has its own footing.)
2. Brand/domain must exist before launch — profiles rank to a domain; migrating later wastes the head start.
3. Comparison pages in v1 or wait? (Recommendation: wait.)
4. Budget for a Turkish health-law sanity check on naming Turkish clinics from a US entity (likely fine — publicly discussing businesses — but cheap to confirm).
