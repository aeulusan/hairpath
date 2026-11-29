# HairPath (working title)

AI-assisted hair loss assessment that qualifies leads for verified hair-transplant clinics. Independent venture — US entity, separate from any clinic.

**Patient flow:** intake questions → guided photo upload (client-side compression + quality warnings) → explicit consent → Claude vision analysis → educational result page → (with consent) case forwarded to verified partner clinics.

## Run it

```bash
cp .env.example .env.local   # fill in values (runs in demo mode without a key)
npm install
npm run dev
```

- Patient funnel: `http://localhost:3000/assessment`
- Operator console: `http://localhost:3000/admin?token=<ADMIN_TOKEN>` — lead list, photos, status pipeline (new → contacted → forwarded → booked → closed). Manual lead routing happens here for the first ~50 leads.

Without `ANTHROPIC_API_KEY` the funnel works end-to-end with a clearly-labeled mock result.

## Architecture

| Piece | MVP choice | Production path |
|---|---|---|
| App | Next.js 15, App Router, Tailwind 4 | same, deployed on Vercel/Render |
| AI analysis | Claude vision (`claude-opus-5-5`), strict tool use (`tool_choice: auto` — forced tool choice is removed on current models) → zod-validated JSON (`src/lib/analysis.ts`) | add doctor-labeled eval set; calibrate prompt against it before launch |
| DB | SQLite via better-sqlite3 (`data/app.db`, `src/lib/db.ts`) | Postgres (Supabase/Neon) — port the DAO functions only |
| Photo storage | local disk `data/uploads/` (gitignored, never `public/`) (`src/lib/storage.ts`) | S3 us-east-1 / Supabase Storage with signed URLs; same interface |
| Photo quality | client canvas checks: brightness + Laplacian blur (`src/lib/photo-quality.ts`) | add MediaPipe FaceLandmarker: face presence + head pose per angle |
| Uploads | client-side compress → JPEG @1600px (`browser-image-compression`); canvas re-encode strips EXIF/GPS | keep |
| Admin | token-gated `/admin` | real auth (Clerk/Supabase) + clinic portal |
| Discover sources | Google News RSS (keyless); Reddit Data API, YouTube, Brave forum search — each enabled by its env key | weekly cron hitting `/api/admin/ingest` |

## Compliance notes (US)

- **Framing:** every output is an "educational estimate"; final assessment is a licensed physician's. Keeps the product out of unlicensed-practice and FDA SaMD territory. Don't weaken this copy.
- **FTC:** clinic-sharing consent is a separate, optional, plainly-worded checkbox (GoodRx/BetterHelp enforcement is about exactly this). Leads without that consent must never be forwarded — the admin console flags them. Paid clinic relationships are disclosed in the footer.
- **State health-data laws:** build to Washington MHMD standard (explicit consent to collect + share, deletion on request). Deletion endpoint is on the roadmap — until then, delete manually from `data/`.
- Result URLs are unguessable nanoids — acceptable for MVP, add auth before scale.

## Roadmap (ordered)

1. Email notifications (lead confirmation + operator alert) — Resend
2. Rate limiting + Cloudflare Turnstile on `/api/assessments`
3. MediaPipe head-pose/face checks in `PhotoCapture`
4. Data deletion request flow (MHMD)
5. Postgres + S3 migration; deploy
6. Clinic portal (lead inbox, accept/decline, status) + Stripe per-lead billing
7. Doctor-labeled eval set → prompt calibration → confidence thresholds
