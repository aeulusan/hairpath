# HairPath

**An honest, AI-assisted hair-loss assessment — including when the answer is "don't get surgery."** Plus neutral, source-linked research on what the public actually says about hair-transplant clinics.

🌐 [hairpath.io](https://hairpath.io) · [How it's built](https://hairpath.io/how-its-built) · [Methodology](https://hairpath.io/clinics/methodology)

![Next.js 15](https://img.shields.io/badge/Next.js_15-black?logo=nextdotjs) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Claude API](https://img.shields.io/badge/Claude_API-D97757?logo=anthropic&logoColor=white) ![Postgres](https://img.shields.io/badge/Postgres-4169E1?logo=postgresql&logoColor=white) ![Deployed on Vercel](https://img.shields.io/badge/Vercel-black?logo=vercel)

<p>
  <img src="docs/screenshots/home.jpg" alt="HairPath homepage" width="49%" />
  <img src="docs/screenshots/clinic-page.jpg" alt="Clinic research page with patient-documented case data" width="49%" />
</p>

Most of the hair-transplant internet is built to get you to a yes. HairPath starts from the other end: a conservative, educational AI estimate of where you stand (a starting point — treatment decisions belong with a licensed physician), and clinic research pages that only say what public sources say — attributed, quoted, and linked.

**Why the engineering is interesting:**

- **Bounded AI, not agents** — two single structured calls (Claude vision assessment, grounded clinic-discussion synthesis) with strict JSON schemas, zod re-validation, and code-enforced invariants on top of prompt rules. No loops, no framework.
- **Human review where it matters** — AI-written clinic summaries stay drafts until a person approves each one. The assessment goes straight to the patient, framed as an educational estimate, with treatment decisions left to a licensed physician. Extracted case facts (grafts, follow-up, price) publish without review, each linked to its source thread.
- **Local-first AI observability** — every model call traced to our own DB (tokens, cost, latency, raw output, prompt version); health data never goes to third-party trace SaaS.
- **Compliance as architecture** — consent hard-blocks forwarding, EXIF stripped client-side, photos in private storage behind signed URLs, defamation posture enforced in both prompt and code.
- **Dual-driver persistence** — one DAO; Postgres + S3 in production, SQLite + disk for zero-setup dev.

Independent venture — US entity, separate from any clinic (conflict disclosed on-site).

## Architecture at a glance

```mermaid
flowchart LR
  subgraph Patient funnel
    A[Intake + guided photos<br/>client-side compression, EXIF stripped] --> B[Rate limiter<br/>per-IP + global cost cap]
    B --> C[Claude vision<br/>strict JSON schema + zod]
    C --> D[Educational result<br/>+ similar documented cases]
    D --> E[Patient picks clinics<br/>explicit consent event]
    E --> F[Clinic notified: anonymous summary<br/>photos only after explicit accept]
  end

  subgraph Discover pipeline
    G[News · YouTube · Reddit via Brave<br/>· permissioned forums] --> H[Case-fact extraction<br/>grafts, follow-up — null over guessing]
    G --> I[Claude synthesis<br/>attributed quotes, 2-source rule]
    I --> J[Human review gate] --> K[Clinic research pages]
    H --> D
  end

  C & I & H --> T[(AI trace log<br/>tokens · cost · raw output)]
  T & K & D --> P[(Postgres + S3<br/>SQLite + disk in dev)]
```

<img src="docs/screenshots/clinic-research.jpg" alt="Clinic research index with fact filters" width="70%" />

---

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
| DB | dual-driver (`src/lib/data.ts`): Postgres when `DATABASE_URL` is set, local SQLite otherwise | set `DATABASE_URL` (Supabase/Neon); one-time data copy via `node scripts/migrate-to-cloud.mjs` |
| Photo storage | dual-driver (`src/lib/storage.ts`): S3-compatible bucket + signed URLs when `STORAGE_S3_*` is set, local disk otherwise | set `STORAGE_S3_*` (Supabase Storage S3 keys); same migration script uploads existing photos |
| Photo quality | client canvas checks: brightness + Laplacian blur (`src/lib/photo-quality.ts`) | add MediaPipe FaceLandmarker: face presence + head pose per angle |
| Uploads | client-side compress → JPEG @1600px (`browser-image-compression`); canvas re-encode strips EXIF/GPS | keep |
| Admin | token-gated `/admin` | real auth (Clerk/Supabase) + clinic portal |
| Discover sources | Google News RSS (keyless); Reddit Data API, YouTube, Brave forum search — each enabled by its env key | weekly cron hitting `/api/admin/ingest` |

## Compliance notes (US)

- **Framing:** every output is an "educational estimate"; final assessment is a licensed physician's. Keeps the product out of unlicensed-practice and FDA SaMD territory. Don't weaken this copy.
- **FTC:** clinic-sharing consent is a separate, optional, plainly-worded checkbox (GoodRx/BetterHelp enforcement is about exactly this). Leads without that consent must never be forwarded — the admin console flags them. Paid clinic relationships are disclosed in the footer.
- **State health-data laws:** build to Washington MHMD standard (explicit consent to collect + share, deletion on request). Deletion endpoint is on the roadmap — until then, delete manually from `data/`.
- Result URLs are unguessable nanoids — acceptable for MVP, add auth before scale.

## Deploying (Vercel + Supabase)

1. Create a Supabase project: copy the **pooled** Postgres connection string → `DATABASE_URL`; create a **private** storage bucket and S3 access keys → `STORAGE_S3_*` (endpoint `https://<ref>.storage.supabase.co/storage/v1/s3`).
2. Copy local data up once: `node scripts/migrate-to-cloud.mjs` (idempotent; reads `.env.local`).
3. Import the repo in Vercel; set `ANTHROPIC_API_KEY`, `ADMIN_TOKEN`, `DATABASE_URL`, `STORAGE_S3_*`, and the discover keys as env vars.
4. Point the domain's DNS at Vercel; set up `feedback@` forwarding (ImprovMX).
5. Before announcing: rate limiting + Turnstile on `/api/assessments` (roadmap item 2).

## Roadmap (ordered)

1. Email notifications (lead confirmation + operator alert) — Resend
2. Rate limiting + Cloudflare Turnstile on `/api/assessments`
3. MediaPipe head-pose/face checks in `PhotoCapture`
4. Data deletion request flow (MHMD)
5. Postgres + S3 migration; deploy
6. Clinic portal (lead inbox, accept/decline, status) + Stripe per-lead billing
7. Doctor-labeled eval set → prompt calibration → confidence thresholds
