# HairPath content registry

Memory for the Monitor → Draft → Publish flow. One row per guide; refresh ~every 60 days
(freshness materially lifts AI-search citations). Site: https://www.hairpath.io/guides

| Date | Lang | Title | Primary question | URL | Status | Refresh due |
|---|---|---|---|---|---|---|
| 2026-12-05 | EN | How Many Hair Grafts Do I Need? | how many grafts do I need for a hair transplant | /guides/how-many-grafts-do-i-need | published | 2027-02-03 |
| 2026-12-05 | EN | How Much Does a Hair Transplant Cost in Turkey? | how much does a hair transplant cost in turkey | /guides/hair-transplant-cost-turkey | drafted | 2027-02-03 |
| 2026-12-05 | EN | Norwood 3: Do You Actually Need a Transplant Yet? | norwood 3 do I need a hair transplant or medication | /guides/norwood-3-do-i-need-a-transplant | drafted | 2027-02-03 |
| 2026-12-05 | EN | FUE vs DHI: What's Actually Different? | difference between FUE and DHI hair transplant | /guides/fue-vs-dhi | drafted | 2027-02-03 |
| 2026-12-12 | EN | Hair Graft Calculator (interactive tool) | hair graft calculator / how many grafts by Norwood | /tools/graft-calculator | published | 2027-02-10 |
| 2026-12-12 | EN | What's My Norwood? (interactive tool) | what norwood am I / norwood scale self check | /tools/whats-my-norwood | published | 2027-02-10 |
| 2026-12-12 | EN | What People Actually Paid for Hair Transplants (data study) | how much do people actually pay for a hair transplant | /guides/what-people-actually-pay-for-a-hair-transplant | published | 2027-02-10 |

## Data study notes (SHIPPED 2026-12-12 — row above)

Original data: 42 patient-stated prices rendered from src/config/cost-study.json, which
is also the published dataset (public GitHub). Refresh = re-run extraction
(`facts=only`), re-curate new priced rows into the JSON, bump updatedAt.

Curation log 2026-12-12: 48 extracted (prompt v2) → 42 published. Deduped same-story
multi-sub posts (Smile Hair ×3, Eugenix ×2); corrected clinic labels where the
pipeline misattributed (the "Medical Hair" alias pulls in unrelated Mexico/Pakistan
threads; "Dr. Erdogan" collides between ASMED and Smile Hair); excluded 3 rows:
M20 regret thread (provider/country unverifiable), Dr. Ferreira row (title/URL
mismatch), 2002 H&W thread ("1,500 hairs" — hairs vs grafts ambiguous). Currencies
never guessed: 4 rows show "$" with a footnote. Headline: Turkey package €2,900–4,600
paid; Turkey premium €8,000–12,500; US $10,000–13,000; Canada $16,000–30,000.

Matching fix 2026-12-14: forum/Reddit threads are now filed under a clinic only when
the title or excerpt names it (matchTerms in seed-clinics.json), and extraction
(prompt v3) confirms the procedure was done there. The off-target hits that supplied
the study's Mexico, Pakistan and some US rows are now hidden from case_facts, so a
refresh will NOT find those rows again — the published JSON keeps them (each links
its thread), but new rows for untracked clinics need those clinics added to the seed.

## Topic backlog (next candidates, ordered)

1. Hair transplant at 25: why young + aggressive loss changes the plan (informational, donor-budget angle)
2. Who actually performs your surgery in a "doctor-led" clinic? (expand existing /clinics/who-performs-your-surgery into query-matched guide)
3. Hair transplant recovery timeline: day by day to month 12 (informational)
4. Norwood scale explained with photos of each stage (informational, high volume)
5. Is a hair transplant worth it? Regret, satisfaction, and who shouldn't do it (commercial-adjacent, honesty angle)

## Rules learned

- Neutral product: no clinic promotion, CTA is always the free assessment.
- Medical reviewer: Dr. Sibel Ulusan, MD (authorized by founder, 2026-12-05), always with the founder-affiliation disclosure inline. She should actually read new/changed articles — flag drafts to the founder for her review.
- Never state author names or figures the research didn't return; where sources disagree, show the range.
