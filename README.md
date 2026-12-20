# Octal Foundry

> A smart study partner that spots where you get stuck, pulls hints from your own class notes, and gives you quick daily practice until you truly master it.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2B-4169E1?logo=postgresql&logoColor=white)
![pgvector](https://img.shields.io/badge/pgvector-HNSW-336791?logo=postgresql&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?logo=drizzle&logoColor=black)
![License](https://img.shields.io/badge/License-ISC-blue.svg)

---

## The Problem

Traditional studying in STEM and engineering courses is broken:

1. **Feedback arrives too late**: Students wait days or weeks for assignment grades or office hours. By the time they learn they misunderstood a core step, lectures have moved on to advanced topics.
2. **Studying what you already know**: Typical study plans are one-size-fits-all. Students waste hours re-reading familiar chapters while neglecting high-friction concepts.
3. **Repeated mental traps**: When tackling difficult problem sets, learners repeat the exact same conceptual pitfalls (like forgetting to flip an inequality sign or missing an off-by-one pointer arithmetic condition) because isolated grading marks answers wrong without diagnosing *why*.
4. **Answer-giving AI**: Standard chat LLMs either hallucinate or hand out completed solutions directly, eliminating the cognitive struggle needed for deep understanding.

---

## The Solution — A Closed-Loop Academic Copilot

Octal Foundry replaces passive cramming with an autonomous, schedule-aware closed loop:

```
[Upload Work] ──> [Diagnose Misconception] ──> [Save to Mastery Profile]
       ▲                                                     │
       │                                                     ▼
[Resolve Mastery] ◄── [Daily Targeted Practice] ◄── [RAG Context Retrieval]
```

1. **Contextualized Uploads**: Students submit code or photos of handwritten math proofs tagged directly to specific syllabus milestones.
2. **Deep Misconception Diagnosis**: Multi-step reasoning models isolate the conceptual gap without revealing the final answer.
3. **Persistent Mastery Profile**: Misconceptions are aggregated into a persistent knowledge base that tracks error frequencies and states (`active` vs. `resolved`).
4. **pgvector-Powered RAG**: When generating follow-up check-ins, the engine performs vector similarity search against the student’s uploaded textbooks and lecture slides.
5. **Targeted Daily Probes**: The platform delivers daily 2-minute questions with explicit context explaining *why* the question was chosen based on recent struggles.
6. **Feedback & Resolution Loop**: Answering a probe with solid understanding automatically resolves the misconception in the database.

---

## What's New in This Release

- **One-Click Demo Login**: `POST /api/auth/demo-login` generates a Supabase magic-link `token_hash` that the frontend exchanges via `supabase.auth.verifyOtp` for instant exploration.
- **4-Step Onboarding Tour**: `OnboardingModal.tsx` guides first-time users through the workspace, gated on `GET /api/users/me` (`hasOnboarded`).
- **Semester / Holiday Mode Toggle**: Switch the dashboard between active-semester study plans and off-campus project/career mode.
- **Career Explorer (`ExploreApplications.tsx`)**: Maps extracted timetable units to real-world engineering tracks via `mapUnitsToIndustry.ts`, cached in `industry_recommendation_cache`.
- **My Roadmaps (`MyRoadmaps.tsx`)**: Multi-track academic and industry roadmaps backed by `roadmap`, `milestones`, `milestone_dependencies`, and `pace_checkpoints`.
- **Study Resources Library (`Resources.tsx`)**: PDFs (`<= 50MB`) are parsed with `pdf-parse` v2, chunked (1,000 characters), embedded via `embedMany` into `resource_chunks`, guarded by a 10-minute `PROCESSING_TIMEOUT`, surfaced with structured `error_code` / `error_message` fields, and opened via 60-second signed URLs (`GET /api/resources/:id/url`).
- **Daily Probes & Weakness Profile Widgets**: Dashboard widgets (`DailyProbeWidget`, `WeaknessProfileWidget`, `ConceptMasteryWidget`) for daily targeted practice and misconception tracking.
- **Analytics & Profile Pages**: Dedicated `/analytics` and `/profile` views with display name editing, theme/mode toggles, app version display, and a single Sign out action.
- **Mobile Bottom Navigation**: Fixed 5-tab mobile bar (`Dashboard`, `Timetable`, `Focus`, `Resources`, `Profile`) replacing the mobile drawer.
- **PWA Update Safety**: Prompt-mode service worker with 45-minute checks, `visibilitychange` and `online` triggers, `GET /api/health` `minClientVersion` (3-second fail-safe), and a `useBusyStore` guard to prevent reloads during active focus sessions or open dialogs.

---

## User Journey

1. **Landing & Auth (`Welcome.tsx`, `Auth.tsx`, `AuthCallback.tsx`)**: Visitors land on `/`, sign up or log in via email/OAuth, or click **Explore Live Demo** to sign in via `POST /api/auth/demo-login`.
2. **Onboarding (`OnboardingModal.tsx`)**: New users (and demo sessions) see a 4-step walkthrough that marks `hasOnboarded` via `GET /api/users/me` / onboarding completion.
3. **Timetable Upload (`Timetable.tsx`)**: Students upload a timetable photo (OCR-parsed into `timetables`, `timetable_entries`, `units`, and `timetable_sessions`) or add classes manually.
4. **Dashboard Sprints (`Dashboard.tsx`)**: In Semester mode, students see Today's Study Plan (`WeekendSprintCard` / `MidWeekSyncWidget`), Topic Progress, Daily Practice Questions, and Focus Areas. In Holiday mode, the dashboard switches to off-campus project mode.
5. **Focus Submissions (`AIReviewLab.tsx`)**: Students submit code or math work tagged to a milestone or unit for structured hints (`toneGuardrail.ts`) and optional Piston code execution.
6. **Diagnosis & OttoAI Chat (`AIReviewLab.tsx`)**: When a submission needs deeper help, `createDiagnosis.ts` logs conceptual gaps to `student_misconceptions`, and students can ask follow-up questions in OttoAI Chat.
7. **Daily Probes (`Dashboard.tsx`)**: Students answer 2-minute targeted questions generated from their active misconceptions and uploaded resources.
8. **Resources (`Resources.tsx`)**: Students upload course PDFs (`<= 50MB`), track processing status (`processing`, `ready`, `failed`), and open files via 60-second signed URLs.
9. **Career Explorer & Roadmaps (`ExploreApplications.tsx`, `MyRoadmaps.tsx`)**: Students map their classes to industry career tracks and track step-by-step milestones and pace checkpoints.
10. **Analytics & Profile (`Analytics.tsx`, `Profile.tsx`)**: Students review study metrics on `/analytics` and manage their display name, study mode, theme, PWA install, and sign-out on `/profile`.

---

## Demo Login

For judges and reviewers, the landing page (`Welcome.tsx`) includes a one-click **Explore Live Demo** button:

1. Frontend calls `POST /api/auth/demo-login`.
2. Backend uses the Supabase Admin SDK to generate a magic-link `token_hash` for the configured demo account (`DEMO_EMAIL`, e.g. `demo@example.com`).
3. Frontend exchanges the `token_hash` via `supabase.auth.verifyOtp` and navigates to `/dashboard`.
4. The demo account always sees the onboarding tour on dashboard visits without permanently mutating `hasOnboarded` in the database.

---

## Route Map & API Surface

### Frontend Routes

| Route | Page File | Purpose |
|---|---|---|
| `/` | `Welcome.tsx` | Public landing page and Demo Login |
| `/auth`, `/login`, `/signup` | `Auth.tsx` | Email/password and Google OAuth authentication |
| `/auth/callback` | `AuthCallback.tsx` | Supabase OAuth callback handler |
| `/dashboard` | `Dashboard.tsx` | Semester/Holiday dashboard, study plan, probes, and focus areas |
| `/timetable` | `Timetable.tsx` | Timetable image upload, OCR review, and Today's Schedule |
| `/focus` | `AIReviewLab.tsx` | Code/math submissions, diagnosis, and OttoAI chat |
| `/resources` | `Resources.tsx` | PDF study library upload, status tracking, and signed-URL open |
| `/applications` | `ExploreApplications.tsx` | Unit-to-industry career track explorer |
| `/roadmaps` | `MyRoadmaps.tsx` | Academic and industry milestone roadmaps |
| `/analytics` | `Analytics.tsx` | Study activity and progress metrics |
| `/profile` | `Profile.tsx` | Account settings, mode/theme toggles, version info, and sign out |

### Backend API Surface

| Endpoint Group | Purpose |
|---|---|
| `GET /api/health` | Health check and `minClientVersion` compatibility check |
| `POST /api/auth/demo-login` | Public endpoint returning a Supabase `token_hash` for the demo account |
| `GET /api/users/me` | Current user profile and `hasOnboarded` status |
| `/api/timetable`, `/api/calendar` | Timetable image upload, OCR extraction, unit/session management, and schedule |
| `/api/submission` | Code and math work submissions |
| `/api/diagnosis`, `/api/diagnosis/chat`, `/api/ai` | Concept diagnosis and OttoAI contextual chat |
| `/api/sync-content`, `/api/probes` | Daily study plan blocks and targeted concept probes |
| `/api/curriculum` | Unit-to-industry career mapping |
| `/api/roadmap`, `/api/pace-checkpoint` | Roadmap generation, milestones, and pace checkpoints |
| `/api/resources`, `GET /api/resources/:id/url` | PDF resource ingestion, status listing, and 60-second signed URLs |
| `/api/analytics` | Study activity and submission analytics |

---

## Technical Architecture

### System Sequence Diagram

```
Browser (React PWA)
   │
   ├──► Supabase Auth (JWT / verifyOtp)
   │
   ├──► Supabase Storage (timetable-images, math-submissions, resource-documents)
   │       ▲
   │       │ (60s signed URLs)
   └──► Express API (JWT middleware + Zod)
           │
           ├──► Drizzle ORM ──► PostgreSQL + pgvector
           │
           ├──► Cloudflare Workers AI (generateObject / embedMany)
           │
           └──► Piston Code Execution (with Llama 3.3 70B simulation fallback)
```

### Stack Breakdown

| Layer | Technology | Role & Notes |
|---|---|---|
| **Frontend** | React, Vite, TypeScript, Zustand | Single-page application with dark/light theming, reactive stores, and interactive AI review chat. |
| **Styling** | Tailwind CSS | Uses `@custom-variant dark` linked to `[data-theme='dark']` for WCAG AA compliance. |
| **Backend API** | Node.js (ESM), Express | RESTful API with route-scoped rate limiting and Zod schema validations. |
| **Database & ORM** | PostgreSQL, Drizzle ORM | Strongly typed schemas with migrations managed through Drizzle Kit. |
| **Vector Search** | pgvector (`HNSW`) | 768-dimensional embeddings indexed using `vector_cosine_ops` with HNSW (`m = 16, ef_construction = 64`). |
| **Authentication** | Supabase Auth | JWT Bearer token validation with automated token refresh in API client handlers. |
| **Object Storage** | Supabase Storage | Isolated buckets for `timetable-images`, `math-submissions`, and `resource-documents`. |
| **AI Orchestration** | Vercel AI SDK | Standardized `generateObject`, `generateText`, and `embedMany` pipelines across models. |
| **Inference Models** | Cloudflare Workers AI | • Reasoning: `@cf/deepseek-ai/deepseek-r1-distill-qwen-32b`<br>• Instruct & Guardrails: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`<br>• Vision OCR: `@cf/meta/llama-3.2-11b-vision-instruct`<br>• Embeddings: `@cf/baai/bge-base-en-v1.5` |
| **Testing** | Vitest | Unit and integration suites for routing, RAG retrieval, probe evaluation, and OCR repair. |

*Exact versions are pinned in `backend/package.json` and `frontend/package.json`.*

---

## Data Model

Core tables defined in `backend/src/db/schema/`:

- **Users**: `users` (includes `hasOnboarded`)
- **Timetable & Schedule**: `timetables`, `timetable_entries`, `units`, `timetable_sessions`, `session_overrides`, `correction_logs`, `session_history`, `academic_terms`
- **Submissions & Diagnosis**: `submissions`, `problem_attempts`, `math_submission_steps`, `diagnoses`, `student_misconceptions`, `review_comments`
- **Probes**: `concept_probes`
- **Career & Roadmaps**: `industry_recommendation_cache`, `roadmap`, `milestones`, `milestone_dependencies`, `pace_checkpoints`
- **Resources & RAG**: `resource_documents` (`status`, `error_code`, `error_message`), `resource_chunks`
- **Telemetry**: `ai_usage_logs`, `user_activity_logs`

---

## Key Architectural Decisions

1. **pgvector for RAG Over Student Resources** ([`backend/src/services/rag.service.ts`](./backend/src/services/rag.service.ts)):
   Uploaded course materials (syllabi, lecture notes, formula sheets) are parsed into 1,000-character chunks and converted into 768-dimensional vector embeddings stored in `resource_chunks`. When a student struggles with a specific concept, `retrieveRelevantContext` executes a cosine distance search (`<->`) using pgvector HNSW indexes to pull syllabus excerpts into the probe generation prompt.
2. **Persistent Student Mastery Profile** ([`backend/src/db/schema/conceptDiagnosis/studentMastery.ts`](./backend/src/db/schema/conceptDiagnosis/studentMastery.ts)):
   Instead of keeping AI diagnoses isolated per problem attempt, [`createDiagnosis.ts`](./backend/src/features/ai/conceptDiagnosis/createDiagnosis.ts) upserts identified conceptual gaps into `student_misconceptions`. A composite unique constraint `(user_id, milestone_id, misconception)` ensures recurring weaknesses increment in frequency rather than creating duplicate records.
3. **Contextualized Multimodal Submissions** ([`frontend/src/pages/AIReviewLab.tsx`](./frontend/src/pages/AIReviewLab.tsx)):
   Math submissions enforce selecting a curriculum milestone prior to upload. Both `sourceImagePath` and `milestoneId` are persisted in `submissions` and `problem_attempts`, allowing [`generateDiagnosis.ts`](./backend/src/features/ai/conceptDiagnosis/generateDiagnosis.ts) to inject the target milestone title and syllabus description into the diagnostic prompt.
4. **Adaptive Practice Resolution Loop** ([`backend/src/features/ai/syncProbe/evaluateProbeResponse.ts`](./backend/src/features/ai/syncProbe/evaluateProbeResponse.ts)):
   When a student completes their daily concept check-in, the evaluator classifies their response (`solid`, `partial`, or `weak`). A `"solid"` rating transitions the active misconception record to `"resolved"`, while a `"weak"` rating increments frequency and triggers another remediation cycle.
5. **Interactive Review Lab Chat** ([`backend/src/features/ai/chat/aiChat.ts`](./backend/src/features/ai/chat/aiChat.ts)):
   Replaced static feedback placeholders with a real-time conversational mentor ("OttoAI") grounded in the active problem statement, previous submission code/math OCR, and diagnostic findings.
6. **Cached Industry Recommendations & Multi-Track Roadmaps** ([`backend/src/db/schema/curriculum/industryRecommendationCache.ts`](./backend/src/db/schema/curriculum/industryRecommendationCache.ts)):
   To eliminate expensive, redundant inference calls, the `industry_recommendation_cache` table stores AI curriculum analyses keyed by a deterministic `unit_signature` (sorted, comma-delimited active unit names). Multi-roadmap tenancy enables students to pursue multiple distinct industry tracks alongside their academic degree roadmap.
7. **Resilient PDF Resource Pipeline** ([`backend/src/features/ai/resources/processResourceDocument.ts`](./backend/src/features/ai/resources/processResourceDocument.ts)):
   Validates PDFs (`<= 50MB`) client-side, logs stage timing and RSS memory on the backend, maps failures to user-safe `error_code` / `error_message` values in `resourceErrors.ts`, and marks `processing` rows older than 10 minutes as `PROCESSING_TIMEOUT` on list reads.
8. **Safe PWA Update Lifecycle** ([`frontend/src/components/UpdatePrompt.tsx`](./frontend/src/components/UpdatePrompt.tsx)):
   Uses `registerType: 'prompt'` with a shared `useBusyStore` flag so updates never reload over an active focus session or open dialog.
9. **One-Click Demo Login** ([`backend/src/routes/authRoutes.ts`](./backend/src/routes/authRoutes.ts)):
   Generates a server-side Supabase magic-link `token_hash` so judges and visitors can explore the authenticated app without creating an account.

---

## PWA & Update Behavior

- **Update Checks**: `UpdatePrompt.tsx` calls `registration.update()` every 45 minutes, when the app returns to the foreground (`visibilitychange` to `visible`), and on `online` events.
- **Minimum Client Version**: Checks `GET /api/health` (`minClientVersion`) with a 3-second `AbortController` timeout; fails safe if offline or unreachable.
- **Busy Guard**: `useBusyStore` tracks active focus work (`AIReviewLab.tsx`) and open dialogs (`ResponsiveDialog.tsx`). Waiting updates only auto-apply on cold start or when backgrounded (`hidden`) while not busy, and manual **Update** asks for confirmation if busy.

---

## Repository Layout

```
octalFoundry/
├── backend/
│   ├── src/
│   │   ├── config/              # Server configuration, demo config, and rate limits
│   │   ├── controllers/         # Express controllers (probes, submissions, chat, sync, curriculum, roadmap, resources)
│   │   ├── db/
│   │   │   ├── client.ts        # Postgres connection pool (postgres.js)
│   │   │   └── schema/          # Drizzle schemas (users, roadmap, conceptDiagnosis, ocrGenerator, resources, etc.)
│   │   ├── features/ai/
│   │   │   ├── chat/            # aiChat.ts (OttoAI in-chat mentor)
│   │   │   ├── conceptDiagnosis/# generateDiagnosis.ts, createDiagnosis.ts
│   │   │   ├── curriculumMapping/# mapUnitsToIndustry.ts
│   │   │   ├── hintGeneration/  # toneGuardrail.ts, createMathReview.ts, createCodeReview.ts
│   │   │   ├── mathOcr/         # extractMathSubmission.ts
│   │   │   ├── ocrGenerator/    # extractTimetable.ts (Vision OCR)
│   │   │   ├── resources/       # processResourceDocument.ts, extractDocumentContent.ts, resourceErrors.ts
│   │   │   ├── roadmap/         # createRoadmap.ts, generateRoadmap.ts (DeepSeek R1)
│   │   │   ├── syncProbe/       # generateAndStoreProbe.ts, evaluateProbeResponse.ts
│   │   │   └── syncSprint/      # getTodaysSyncContent.ts
│   │   ├── migrations/          # Drizzle SQL migrations
│   │   ├── routes/              # Express route groups (/api/auth, /api/curriculum, /api/roadmap, /api/resources, etc.)
│   │   ├── routing/             # Code execution & math expression routing
│   │   └── services/            # rag.service.ts, studentMastery.service.ts
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                 # Typed API functions (curriculum, roadmap, probes, diagnosis, resources)
│   │   ├── components/          # MobileBottomNav, ResponsiveDialog, UpdatePrompt, DailyProbeWidget, WeaknessProfileWidget
│   │   ├── contexts/            # Supabase AuthContext, ThemeContext
│   │   ├── pages/               # Welcome, Auth, Dashboard, Timetable, AIReviewLab, Resources, ExploreApplications, MyRoadmaps, Analytics, Profile
│   │   ├── store/               # Zustand stores (useBusyStore, StoreGlobleState)
│   │   └── lib/                 # apiClient.ts, supabaseClient.ts
│   ├── package.json
│   ├── vercel.json              # SPA rewrites + Cache-Control headers
│   ├── vite.config.ts
│   └── tsconfig.json
├── vercel.json                  # Root Vercel rewrites
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js**: `v20.0.0` or higher
- **npm**: `v10.0.0` or higher
- **PostgreSQL 15+** with the `vector` extension enabled (available natively on [Supabase](https://supabase.com) and [Neon](https://neon.tech))
- **Cloudflare Account**: [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/) credentials

### 1. Clone the Repository

```bash
git clone <repository-url>
cd octalFoundry
```

### 2. Configure Environment Variables

#### Backend Configuration (`backend/.env`)

```ini
# Database Connection (Direct & Transaction pooler)
DATABASE_URL="postgresql://postgres:[PASSWORD]@[HOST]:6543/postgres"
DIRECT_URL="postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres"

# Supabase Auth & Storage
SUPABASE_URL="https://[PROJECT-ID].supabase.co"
SUPABASE_JWT_SECRET="your-supabase-jwt-secret"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"

# Cloudflare Workers AI
CLOUDFLARE_ACCOUNT_ID="your-cloudflare-account-id"
CLOUDFLARE_API_TOKEN="your-cloudflare-api-token"

# Demo Account
DEMO_EMAIL="demo@example.com"

# Optional: Remote Sandbox Code Execution & Client Compatibility
PISTON_URL="https://emkc.org/api/v2/piston/execute"
MIN_CLIENT_VERSION="0.0.0"
PORT=5000
```

#### Frontend Configuration (`frontend/.env`)

```ini
VITE_SUPABASE_URL="https://[PROJECT-ID].supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
VITE_API_BASE_URL="http://localhost:5000"
```

### 3. Provision Supabase Storage Buckets

Create the following storage buckets in your Supabase dashboard with authenticated RLS policies:
1. `timetable-images` (private) — Timetable schedule photos.
2. `math-submissions` (private) — Handwritten math proofs and equation photos.
3. `resource-documents` (private) — Course syllabi, lecture slides, and past papers.

### 4. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 5. Database Setup

For a fresh database, push the Drizzle schema:

```bash
cd backend
npm run db:push
```

For an existing database, `resource_documents.error_code` and `resource_documents.error_message` are **not** in the automated Drizzle migration path and must be applied manually on Supabase Postgres before deploying:

```sql
ALTER TABLE resource_documents ADD COLUMN IF NOT EXISTS error_code text;
ALTER TABLE resource_documents ADD COLUMN IF NOT EXISTS error_message text;
```

### 6. Start the Development Servers

```bash
# Terminal 1: Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2: Frontend Client (http://localhost:5173)
cd frontend
npm run dev
```

### 7. Run Test Suites

```bash
cd backend
npm test -- --run

cd ../frontend
npm run build
npm run lint
```

---

## Deployment

### Frontend (Vercel)

The repository contains two Vercel configuration files:
- `vercel.json` (repo root): SPA `rewrites` only.
- `frontend/vercel.json`: SPA `rewrites` **plus** `Cache-Control` headers (`no-cache` for `sw.js`, `registerSW.js`, `workbox-*.js`, `index.html`, and `manifest.webmanifest`; `public, max-age=31536000, immutable` for `/assets/*`).

When deploying to Vercel, set the project **Root Directory** to `frontend/` so `frontend/vercel.json` is used, **or** copy its `headers` block into the root `vercel.json`.

---

## Roadmap

- Offline-first sync for focus sessions and resource chunks
- Local / edge model fallback for review and diagnosis
- Scoped, revocable demo sessions to replace the single demo account

---

## Contributing

Contributions are welcome! Please open an issue or submit a pull request with a clear description of your changes and test results.

---

## License

This project is licensed under the [ISC License](./backend/package.json).
