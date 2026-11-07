# Octal Foundry

A schedule-aware academic copilot and Socratic AI tutor that turns university timetables into structured study sprints and misconception-diagnosing reviews.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle&logoColor=black)
![License](https://img.shields.io/badge/License-ISC-blue.svg)

---

## The Problem

University students in STEM fields face heavy theoretical coursework without sufficient personalized, hands-on feedback. Lectures introduce abstract concepts, but when students practice through problem sets, programming labs, or mathematical derivations, they are left to debug errors alone or rely on generic AI tools that hallucinate or hand out answers outright—bypassing the cognitive struggle required for deep mastery.

Compounding this is academic schedule fragmentation. Students juggle lectures, laboratory sessions, and commuting, leaving unstructured pockets of free time throughout the week. Without structured coordination between a student's actual university timetable and their self-study hours, study sessions remain disorganized, leading to cramming and unresolved prerequisite deficits.

---

## The Solution — How Octal Foundry Solves It

Octal Foundry embeds directly into a student's actual academic calendar. By extracting formal schedules directly from photos of class timetables, the platform identifies "white space" throughout the week and schedules targeted micro-study sessions called **Sync Sprints**. 

When students submit work, the platform does not simply grade pass/fail or expose the answer. It isolates the exact step or code block where reasoning failed, diagnoses the mental misconception, and guides the student forward through Socratic hints.

```
Class Timetable Photo ──> Vision OCR ──> Prerequisite Milestone Roadmap
                                                      │
                                                      ▼
Code & Handwritten Math ──> Sandboxed Testing ──> Socratic Misconception Diagnosis
```

### Primary User Journey

1. **Ingest Timetable** ([`frontend/src/pages/Timetable.tsx`](./frontend/src/pages/Timetable.tsx)): The student uploads a photo of their semester class schedule. Vision OCR extracts course codes, meeting times, and rooms, automatically generating a milestone learning roadmap.
2. **Schedule-Aware Sprints** ([`frontend/src/pages/Dashboard.tsx`](./frontend/src/pages/Dashboard.tsx)): The system inspects today's calendar and opens study windows—prioritizing introductory milestones between midweek lectures and remediation reviews on weekends.
3. **Submit Work in Focus Sessions** ([`frontend/src/pages/AIReviewLab.tsx`](./frontend/src/pages/AIReviewLab.tsx)): Students write code in 8 supported languages or upload photos of handwritten mathematical steps.
4. **Socratic Misconception Diagnosis** ([`backend/src/features/ai/conceptDiagnosis/generateDiagnosis.ts`](./backend/src/features/ai/conceptDiagnosis/generateDiagnosis.ts)): Rather than showing the solution, the reasoning engine diagnoses the student's underlying gap and passes it through an automated tone safety guardrail.
5. **Knowledge Tracing** ([`frontend/src/pages/Analytics.tsx`](./frontend/src/pages/Analytics.tsx)): Daily probing questions assess conceptual retention, updating concept mastery telemetry over time.

### Key Features

- **Timetable Vision OCR**: Converts photos of weekly academic timetables into structured database records using vision models and regex-driven repair pipelines.
- **DAG Learning Roadmaps**: Maps university course codes to sequential learning milestones with prerequisite dependency graphs.
- **Dual-Mode Submission Lab**: Evaluates both code (JavaScript, TypeScript, Python, Java, C, C++, C#, PHP) and handwritten mathematical proofs.
- **Reasoning-Driven Diagnosis**: Identifies root misconceptions using deep reasoning models without revealing final answers.
- **Socratic Tone Guardrail**: Audits AI feedback to ensure coaching remains encouraging, inquiry-based, and non-punitive before reaching the student.
- **RAG Course Knowledge Base**: Parses course PDFs and lecture slides into chunked text with vector embeddings for context-grounded study.

---

## Technical Architecture

### Stack Table

| Layer | Technology | Role & Architecture Notes |
|---|---|---|
| **Frontend** | React 19, Vite 8, TypeScript 6 | Single-page application with client-side routing via React Router DOM v7. |
| **Styling** | Tailwind CSS v4 | Uses `@custom-variant dark` linked to `[data-theme='dark']` for full theme switching. |
| **State Management** | Zustand 5 | Client-side reactive stores for active focus modes and hydrated timetable modules. |
| **Backend API** | Node.js (ESM), Express 5 | RESTful API with route-scoped rate limiting and centralized error handling. |
| **Database & ORM** | PostgreSQL, Drizzle ORM 0.45 | Strongly typed schemas with migrations managed through Drizzle Kit. |
| **Authentication** | Supabase Auth | JWT Bearer token validation with custom role assertions (`student`, `admin`). |
| **Object Storage** | Supabase Storage | Isolated buckets for timetables, handwritten math, and course syllabus PDFs. |
| **AI Orchestration** | Vercel AI SDK 7, Workers AI Provider 4 | Standardized `generateObject` and `embedMany` pipelines across Cloudflare models. |
| **Inference Models** | Cloudflare Workers AI | • Instruct & Guardrails: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`<br>• Reasoning: `@cf/deepseek-ai/deepseek-r1-distill-qwen-32b`<br>• Vision OCR: `@cf/meta/llama-3.2-11b-vision-instruct`<br>• Embeddings: `@cf/baai/bge-base-en-v1.5` |
| **Code Execution** | Piston API + AI Simulation Fallback | Sandboxed remote execution with automatic fallback to Llama 3.3 70B execution simulation. |
| **Testing** | Vitest 4 | Unit and integration test suites covering OCR repair, routing, and AI schemas. |

### System Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant UI as React Frontend
    participant API as Express Backend
    participant Storage as Supabase Storage
    participant DB as Postgres (Drizzle)
    participant AI as Cloudflare Workers AI
    participant Runner as Piston / AI Sandbox

    Note over Student, UI: 1. Timetable Upload Flow
    Student->>UI: Uploads timetable photo
    UI->>Storage: Stores file in timetable-images bucket
    UI->>API: POST /api/timetable/timetables { sourceImagePath }
    API->>Storage: Creates short-lived signed URL
    API->>AI: Vision OCR (@cf/meta/llama-3.2-11b-vision-instruct)
    AI-->>API: Raw timetable matrix JSON / text
    API->>API: Normalizes time ranges, room codes, and course codes
    API->>DB: Inserts timetables and timetable_entries rows
    API-->>UI: 201 Created with normalized schedule
    API-)AI: Async roadmap resolution (@cf/deepseek-ai/deepseek-r1-distill-qwen-32b)

    Note over Student, UI: 2. Focus Session Review Flow
    Student->>UI: Submits code or handwritten math proof
    UI->>API: POST /api/submission/submissions
    alt Code Submission
        API->>Runner: Executes in Piston or simulates with Llama 3.3 70B
        Runner-->>API: { outcome: "syntax_error" | "runtime_error" | "valid", stdout }
    else Math Submission
        API->>AI: Extracts equation steps from math-submissions image
        API->>API: Evaluates expression correctness with mathjs
    end
    API->>DB: Stores problemAttempt and submission records
    
    alt If submission needs review
        UI->>API: POST /api/diagnosis/diagnoses
        API->>AI: Diagnoses misconception (DeepSeek R1 Distill)
        AI-->>API: Conceptual gap & suggested remediation
        API->>AI: Tone Guardrail check (Llama 3.3 70B)
        API->>DB: Saves diagnosis linked to submission
        API-->>UI: Socratic guidance displayed to student
    end
```

### Data Model

```mermaid
erDiagram
    users ||--o{ timetables : "owns"
    users ||--o{ roadmap : "has"
    users ||--o{ problem_attempts : "attempts"
    users ||--o{ concept_probes : "answers"
    users ||--o{ resource_documents : "uploads"

    timetables ||--|{ timetable_entries : "contains"
    timetable_entries }o--o| roadmap : "resolves to"

    roadmap ||--|{ milestones : "defines"
    milestones ||--o{ milestone_dependencies : "depends on"
    milestones ||--o{ problem_attempts : "targets"
    milestones ||--o{ concept_probes : "assesses"

    problem_attempts ||--|{ submissions : "records"
    submissions ||--o{ math_submission_steps : "breaks down into"
    submissions ||--o| diagnoses : "receives"

    resource_documents ||--|{ resource_chunks : "chunked into"
```

### Key Architectural Decisions

1. **Multi-Model Cloudflare Workers AI Architecture** ([`backend/src/lib/ai/modelConfig.ts`](./backend/src/lib/ai/modelConfig.ts)): Rather than using a single monolithic API for all tasks, Octal Foundry routes subtasks to specialized models: Llama 3.2 11B for Vision OCR, DeepSeek R1 Distill Qwen 32B for multi-step reasoning, Llama 3.3 70B for instruction formatting and tone checking, and BAAI BGE for vector embeddings.
2. **Two-Tiered Code Execution Engine** ([`backend/src/routing/executeCode.ts`](./backend/src/routing/executeCode.ts)): Submissions attempt execution via the Piston sandbox API. If external network execution is blocked (e.g. whitelist restrictions) or self-hosted instances are offline, execution automatically falls back to an AI compiler and runtime simulator without interrupting the student's workflow.
3. **Automated Tone Safety Guardrail** ([`backend/src/features/ai/hintGeneration/toneGuardrail.ts`](./backend/src/features/ai/hintGeneration/toneGuardrail.ts)): AI-generated feedback passes through a validation layer before presentation. It checks that responses use Socratic questioning, remain supportive, and never reveal direct answers.
4. **Resilient Schema Repair for Vision OCR** ([`backend/src/features/ai/ocrGenerator/extractTimetable.ts`](./backend/src/features/ai/ocrGenerator/extractTimetable.ts), [`backend/src/features/ai/mathOcr/extractMathSubmission.ts`](./backend/src/features/ai/mathOcr/extractMathSubmission.ts)): Vision language models often emit explanatory text or markdown fences alongside JSON. Dedicated `repairMarkdownJSON` and `repairMathJSON` functions strip fences, normalize military time ranges, handle merged table headers, and validate schema integrity before throwing errors.
5. **Database-Hydrated Persistence Across Sessions** ([`backend/src/controllers/timetableController.ts`](./backend/src/controllers/timetableController.ts), [`frontend/src/pages/Timetable.tsx`](./frontend/src/pages/Timetable.tsx)): Ingested timetables and course resources are persisted directly to PostgreSQL via Drizzle ORM and rehydrated into Zustand stores on page mount, ensuring student schedules remain accessible across logins.

### Repository Layout

```
octalFoundry/
├── backend/
│   ├── src/
│   │   ├── config/              # Rate limits and server configuration
│   │   ├── controllers/         # Express request handlers for all domains
│   │   ├── db/                  # Drizzle connection client and table schemas
│   │   ├── features/ai/         # AI pipelines: OCR, diagnosis, roadmaps, probes
│   │   ├── lib/ai/              # Vercel AI SDK provider setup & model catalog
│   │   ├── middleware/          # Supabase auth, error handling, rate limiting
│   │   ├── routes/              # Express route definitions mounted to /api
│   │   └── routing/             # Code & math submission verification engines
│   ├── package.json             # Backend dependencies and scripts
│   └── tsconfig.json            # Node ESM TypeScript configuration
├── frontend/
│   ├── src/
│   │   ├── api/                 # Typed API client functions for all backend routes
│   │   ├── components/          # Reusable UI widgets, dropzones, navigation
│   │   ├── contexts/            # Supabase auth context and session provider
│   │   ├── features/            # Feature-specific client handlers
│   │   ├── pages/               # Top-level view routes (Dashboard, Timetable, Focus)
│   │   └── store/               # Zustand global state stores
│   ├── package.json             # Frontend dependencies and build tools
│   ├── vite.config.ts           # Vite bundler and Tailwind configuration
│   └── tsconfig.json            # React JSX TypeScript configuration
├── DEV.MD                       # Team branching, PR, and formatting workflow
└── README.MD                    # Project documentation
```

---

## Getting Started

### Prerequisites

- **Node.js**: `v20.0.0` or higher
- **npm**: `v10.0.0` or higher
- **PostgreSQL**: PostgreSQL 15+ database (or a [Supabase](https://supabase.com) project)
- **Cloudflare Account**: [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/) Account ID and API Token

### 1. Clone the Repository

```bash
git clone <repository-url>
cd octalFoundry
```

### 2. Configure Environment Variables

#### Backend Configuration
Copy the sample environment file in `backend`:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your credentials:

```ini
# PostgreSQL Connection (Supabase Session & Transaction Poolers)
DATABASE_URL="postgresql://postgres:[PASSWORD]@[HOST]:6543/postgres"
DIRECT_URL="postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres"

# Supabase Auth & Storage Administration
SUPABASE_URL="https://[PROJECT-ID].supabase.co"
SUPABASE_JWT_SECRET="your-supabase-jwt-secret"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"

# Cloudflare Workers AI Credentials
CLOUDFLARE_ACCOUNT_ID="your-cloudflare-account-id"
CLOUDFLARE_API_TOKEN="your-cloudflare-api-token"

# Optional: Code Execution Service & DeepSeek Fallback
PISTON_URL="https://emkc.org/api/v2/piston/execute"
# DEEPSEEK_API_KEY="your-optional-deepseek-api-key"
```

#### Frontend Configuration
Copy the sample environment file in `frontend`:

```bash
cp frontend/.env.example frontend/.env
```

Edit `frontend/.env` with your frontend client credentials:

```ini
VITE_SUPABASE_URL="https://[PROJECT-ID].supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
VITE_API_BASE_URL="http://localhost:5000"
```

### 3. Provision Supabase Storage Buckets

In your Supabase project dashboard, ensure the following three storage buckets exist with appropriate authenticated read/write Row Level Security policies:
1. `timetable-images` (private) — stores uploaded class timetable photos.
2. `math-submissions` (private) — stores uploaded handwritten math proof photos.
3. `resource-documents` (private) — stores uploaded syllabi, lecture slides, and PDFs.

### 4. Install Dependencies

Install dependencies for both workspaces:

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 5. Run Database Migrations

Apply the Drizzle ORM schema to your PostgreSQL database:

```bash
cd backend
npm run db:push
```

### 6. Start the Development Servers

Run the backend and frontend in separate terminal windows:

```bash
# Terminal 1: Backend API (runs on http://localhost:5000)
cd backend
npm run dev

# Terminal 2: Frontend Client (runs on http://localhost:5173)
cd frontend
npm run dev
```

### 7. Run Test Suites

Execute unit and integration tests across routing, AI parsing, and submission grading:

```bash
cd backend
npm test -- --run
```

---

## Deployment

### Backend Service (Node.js / Express)
The backend compiles from TypeScript into standard ES modules (`dist/`) and can be deployed to any container or Node.js hosting platform (such as Railway, Render, Fly.io, or AWS ECS):

```bash
cd backend
npm run build
npm start
```
- **Port Binding**: Ensure the host exposes port `5000` (or configure via `process.env.PORT`).
- **Timeouts**: Configure reverse proxy timeouts (e.g. Nginx, Cloudflare) to at least 30 seconds to allow vision OCR and reasoning steps to complete without dropped connections.

### Frontend Client (Vite SPA)
The frontend builds into optimized static assets in `dist/` and can be served from Vercel, Netlify, Cloudflare Pages, or an AWS S3/CloudFront bucket:

```bash
cd frontend
npm run build
npm run preview
```
- **Single Page Application Routing**: Configure rewrite rules so all non-asset requests route to `/index.html`.

---

## Roadmap

Features derived from active codebase markers and uncompleted architectural hooks:

- [ ] **Native PDF Timetable Parsing**: Expand timetable ingestion from image OCR to parse multi-page university PDF syllabi directly.
- [ ] **Interactive In-Chat Mentorship**: Complete socket/chat streaming hookups for real-time Socratic dialogue in the AI Review Lab.
- [ ] **Asynchronous Queueing**: Transition background roadmap resolution from Node `setImmediate` to a distributed queue (e.g. BullMQ / pg-boss) for high-concurrency ingestion resilience.
- [ ] **Canvas / Google Classroom Integration**: Ingest assignment deadlines directly alongside weekly timetables.

---

## Contributing

1. Review [`DEV.MD`](./DEV.MD) for development guidelines, branching conventions, and formatting requirements.
2. Branch out from `dev` (e.g. `git checkout -b feature/your-feature-name`). Never push directly to `main`.
3. Ensure all tests pass (`npm test -- --run` in `backend`) and both projects build cleanly before opening a Pull Request.
4. Open a Pull Request targeting `dev` for code review.

---

## License

This project is licensed under the [ISC License](./backend/package.json).
