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

## Planned data study (blocked on corpus size)

"What hair transplants in Turkey actually cost, according to patients" — original-data
link magnet. The pipeline extracts prices from patient threads since 2026-12-12 (case_facts
prompt v2: price_amount / price_currency / price_all_inclusive). Write it when there are
roughly 50+ cases with a price; check with:
`SELECT count(*) FROM case_facts WHERE is_case=1 AND price_amount IS NOT NULL`.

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
