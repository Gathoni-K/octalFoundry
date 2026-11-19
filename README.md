# Octal Foundry

> A smart study partner that spots where you get stuck, pulls hints from your own class notes, and gives you quick daily practice until you truly master it.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2B-4169E1?logo=postgresql&logoColor=white)
![pgvector](https://img.shields.io/badge/pgvector-HNSW-336791?logo=postgresql&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle&logoColor=black)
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

## Technical Architecture

### End-to-End Request Lifecycle

```mermaid
flowchart TD
    subgraph S1["1. Contextual Submission"]
        Student["Student"] -->|"Uploads Handwritten Math / Code + Milestone"| Submissions["AI Review Lab<br/><code>AIReviewLab.tsx</code>"]
        Submissions -->|"Store Proof Image"| Storage[("Supabase Storage<br/><code>math-submissions</code>")]
        Submissions -->|"Evaluate & Route"| Engine["Routing Engine<br/><code>submitForRouting.ts</code>"]
    end

    subgraph S2["2. OCR & Deep Diagnosis"]
        Engine -->|"Needs Review"| OCR["Math OCR / Step Extraction<br/><code>extractMathSubmission.ts</code>"]
        OCR --> Diagnosis["Reasoning Diagnosis Engine<br/><code>generateDiagnosis.ts</code>"]
        Diagnosis -->|"Milestone Syllabus Context"| Milestones[("Milestones Table<br/><code>milestones</code>")]
        Diagnosis -->|"Upsert Misconception"| WeaknessDB[("Mastery Profile<br/><code>student_misconceptions</code>")]
    end

    subgraph S3["3. RAG Retrieval & Probing Question Generation"]
        Syllabus["Course PDFs & Syllabi"] -->|"Chunk & Embed"| VectorDB[("pgvector Embeddings<br/><code>resource_chunks</code>")]
        WeaknessDB -->|"Active Misconceptions"| SyncEngine["Sync Sprint Engine<br/><code>getTodaysSyncContent.ts</code>"]
        SyncEngine -->|"Cosine Distance Query"| RAGService["RAG Service<br/><code>rag.service.ts</code>"]
        VectorDB -->|"Relevant Excerpts"| RAGService
        RAGService -->|"Context + Misconception"| ProbeGen["Probing Generator<br/><code>generateProbingQuestion.ts</code>"]
        ProbeGen --> StoreProbe[("Concept Probes Table<br/><code>concept_probes</code>")]
    end

    subgraph S4["4. Targeted Practice & Mastery Resolution"]
        StoreProbe --> DailyWidget["Daily Probe Widget<br/><code>DailyProbeWidget.tsx</code>"]
        DailyWidget -->|"Submit Explanation"| EvalService["Probe Evaluator<br/><code>evaluateProbeResponse.ts</code>"]
        EvalService -->|"Solid: Resolve"| Resolved["Mark Misconception<br/><code>status: 'resolved'</code>"]
        EvalService -->|"Weak: Increment"| Increment["Increment Frequency<br/><code>frequency + 1</code>"]
        Resolved --> WeaknessDB
        Increment --> WeaknessDB
    end

    WeaknessDB -.->|"Academic Roadmap Context"| Milestones

    subgraph S5["5. Industry Mapping & Career Roadmap Generation"]
        Timetable["Timetable Photo<br/>(Vision OCR)"] -->|"Extract Enrolled Units"| Units[("Units Table<br/><code>units</code>")]
        Units -->|"Unit Names"| CurriculumAI["Curriculum Strategist AI<br/><code>mapUnitsToIndustry.ts</code>"]
        CurriculumAI -->|"Check Cache"| RecommCache[("Recommendation Cache<br/><code>industry_recommendation_cache</code>")]
        RecommCache -->|"Cache Hit / Miss"| IndustryCards["Industry Explorer UI<br/><code>LearningPath.tsx</code>"]
        IndustryCards -->|"Student Selects Career Track"| RoadmapGen["DeepSeek R1<br/><code>createRoadmap.ts</code>"]
        RoadmapGen -->|"Grouped Phases · Tech Badges · Projects"| IndustryRoadmap[("Roadmap Table<br/><code>type: 'industry'</code>")]
        IndustryRoadmap --> RoadmapRenderer["Roadmap.sh-Style Renderer<br/>Interactive Milestones & Pace Checkpoints"]
    end
```

### Stack Breakdown

| Layer | Technology | Role & Notes |
|---|---|---|
| **Frontend** | React 19, Vite 8, TypeScript 6 | Single-page application with dark/light theming, reactive stores, and interactive AI review chat. |
| **Styling** | Tailwind CSS v4 | Uses `@custom-variant dark` linked to `[data-theme='dark']` for WCAG AA compliance. |
| **Backend API** | Node.js 20+ (ESM), Express 5 | RESTful API with route-scoped rate limiting and Zod schema validations. |
| **Database & ORM** | PostgreSQL 15+, Drizzle ORM 0.45 | Strongly typed schemas with migrations managed through Drizzle Kit and raw SQL down migrations. |
| **Vector Search** | pgvector (`HNSW`) | 768-dimensional embeddings indexed using `vector_cosine_ops` with HNSW (`m = 16, ef_construction = 64`). |
| **Authentication** | Supabase Auth | JWT Bearer token validation with automated token refresh in API client handlers. |
| **Object Storage** | Supabase Storage | Isolated buckets for `timetable-images`, `math-submissions`, and `resource-documents`. |
| **AI Orchestration** | Vercel AI SDK 7 | Standardized `generateObject`, `generateText`, and `embedMany` pipelines across models. |
| **Inference Models** | Cloudflare Workers AI | • Reasoning: `@cf/deepseek-ai/deepseek-r1-distill-qwen-32b`<br>• Instruct & Guardrails: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`<br>• Vision OCR: `@cf/meta/llama-3.2-11b-vision-instruct`<br>• Embeddings: `@cf/baai/bge-base-en-v1.5` |
| **Testing** | Vitest 4 | Unit and integration suites for routing, RAG retrieval, probe evaluation, and OCR repair. |

---

### Key Architectural Decisions

1. **pgvector for RAG Over Student Resources** ([`backend/src/services/rag.service.ts`](./backend/src/services/rag.service.ts)):
   Uploaded course materials (syllabi, lecture notes, formula sheets) are parsed into 500-token chunks and converted into 768-dimensional vector embeddings stored in `resource_chunks`. When a student struggles with a specific concept, `retrieveRelevantContext` executes a cosine distance search (`<->`) using pgvector HNSW indexes to pull syllabus excerpts into the probe generation prompt.
2. **Persistent Student Mastery Profile** ([`backend/src/db/schema/conceptDiagnosis/studentMastery.ts`](./backend/src/db/schema/conceptDiagnosis/studentMastery.ts)):
   Instead of keeping AI diagnoses isolated per problem attempt, [`createDiagnosis.ts`](./backend/src/features/ai/conceptDiagnosis/createDiagnosis.ts) upserts identified conceptual gaps into `student_misconceptions`. A composite unique constraint `(user_id, milestone_id, misconception)` ensures recurring weaknesses increment in frequency rather than creating duplicate records.
3. **Contextualized Multimodal Submissions** ([`frontend/src/pages/AIReviewLab.tsx`](./frontend/src/pages/AIReviewLab.tsx)):
   Math submissions enforce selecting a curriculum milestone prior to upload. Both `sourceImagePath` and `milestoneId` are persisted in `submissions` and `problem_attempts`, allowing [`generateDiagnosis.ts`](./backend/src/features/ai/conceptDiagnosis/generateDiagnosis.ts) to inject the target milestone title and syllabus description into the diagnostic prompt.
4. **Adaptive Practice Resolution Loop** ([`backend/src/features/ai/syncProbe/evaluateProbeResponse.ts`](./backend/src/features/ai/syncProbe/evaluateProbeResponse.ts)):
   When a student completes their daily concept check-in, the evaluator classifies their response (`solid`, `partial`, or `weak`). A `"solid"` rating transitions the active misconception record to `"resolved"`, while a `"weak"` rating increments frequency and triggers another remediation cycle.
5. **Interactive Review Lab Chat** ([`backend/src/features/ai/chat/aiChat.ts`](./backend/src/features/ai/chat/aiChat.ts)):
   Replaced static feedback placeholders with a real-time conversational mentor ("Takopi") grounded in the active problem statement, previous submission code/math OCR, and diagnostic findings.
6. **Cached Industry Recommendations & Multi-Track Roadmaps** ([`backend/src/db/schema/curriculum/industryRecommendationCache.ts`](./backend/src/db/schema/curriculum/industryRecommendationCache.ts)):
   To eliminate expensive, redundant inference calls, the `industry_recommendation_cache` table stores AI curriculum analyses keyed by a deterministic `unit_signature` (sorted, comma-delimited active unit names). Returning students experience instant cache hits unless course enrollments change or an explicit `forceRefresh: true` is triggered. Multi-roadmap tenancy enables students to actively pursue multiple distinct industry tracks alongside their academic degree roadmap.

---

### From Classroom to Career (Industry Mapping)

Octal Foundry bridges the gap between university coursework and high-impact software, AI, and engineering careers.

#### 1. OCR Schedule Ingestion
When a student uploads an image of their class schedule or curriculum registration, our Llama 3.2 Vision OCR pipeline automatically extracts enrolled unit codes and course titles (e.g. `MATH201 — Linear Algebra`, `CS204 — Data Structures & Algorithms`, `STAT301 — Probability Theory`).

#### 2. Curriculum-to-Career Strategist AI ([`backend/src/features/ai/curriculumMapping/mapUnitsToIndustry.ts`](./backend/src/features/ai/curriculumMapping/mapUnitsToIndustry.ts))
Our curriculum mapping engine analyzes prerequisite dependencies and synthesizes **4 to 6 compelling industry career tracks** powered directly by the student's active subjects. Each career track provides:
- **Domain Specialization**: Recognizable tech sectors (e.g. *Artificial Intelligence*, *FinTech*, *Distributed Systems*, *Cybersecurity*).
- **Coursework Connection**: Explains how abstract classroom theorems (like eigenvalues, Markov chains, or graph traversal) directly power production systems.
- **Target Job Roles**: Real-world titles (e.g. *Machine Learning Engineer*, *Quantitative Developer*, *Platform Reliability Engineer*).

#### 3. Roadmap.sh-Style Sequential Renderer ([`frontend/src/pages/LearningPath.tsx`](./frontend/src/pages/LearningPath.tsx))
Selecting an industry track commands DeepSeek R1 to generate a structured, tiered career roadmap:
- **Grouped Progression**: Organized into sequential phases (*Foundations*, *Core Concepts*, *Production Tools & Projects*).
- **Production Tech Badges**: Explicitly specifies modern frameworks and tools (`PyTorch`, `Kafka`, `Docker`, `Rust`, `Kubernetes`).
- **Hands-on Project Challenges**: Real-world project briefs integrated directly into milestone cards.
- **Multi-Roadmap Switching**: Students can create and switch between multiple industry paths simultaneously (e.g., toggling between an *NLP Specialist Track* and a *Quantitative Finance Track*).

---

## Repository Layout

```
octalFoundry/
├── backend/
│   ├── src/
│   │   ├── config/              # Server configuration and rate limits
│   │   ├── controllers/         # Express controllers (probes, submissions, chat, sync, curriculum, roadmap)
│   │   ├── db/
│   │   │   ├── client.ts        # Postgres connection pool (postgres.js)
│   │   │   └── schema/
│   │   │       ├── conceptDiagnosis/ # studentMastery.ts, diagnoses.ts, submission.ts
│   │   │       ├── curriculum/       # industryRecommendationCache.ts
│   │   │       ├── resources/        # resourceDocuments.ts, resourceChunks.ts (pgvector)
│   │   │       ├── roadmap/          # roadmap.ts, milestones.ts, paceCheckpoint.ts
│   │   │       ├── syncProbe/        # conceptProbes.ts
│   │   │       └── ocrGenerator/     # timetable.ts, units.ts, timetableSessions.ts
│   │   ├── features/ai/
│   │   │   ├── chat/            # aiChat.ts (Takopi in-chat mentor)
│   │   │   ├── conceptDiagnosis/# generateDiagnosis.ts, createDiagnosis.ts
│   │   │   ├── curriculumMapping/# mapUnitsToIndustry.ts
│   │   │   ├── hintGeneration/  # toneGuardrail.ts, createMathReview.ts
│   │   │   ├── mathOcr/         # extractMathSubmission.ts
│   │   │   ├── ocrGenerator/    # extractTimetable.ts (Vision OCR)
│   │   │   ├── roadmap/         # createRoadmap.ts, generateRoadmap.ts (DeepSeek R1)
│   │   │   ├── syncProbe/       # generateAndStoreProbe.ts, evaluateProbeResponse.ts
│   │   │   └── syncSprint/      # getTodaysSyncContent.ts
│   │   ├── migrations/          # 0000 to 0015 Drizzle SQL migrations + rollbacks
│   │   ├── routes/              # Express route groups (/api/curriculum, /api/roadmap, /api/sync-probe, etc.)
│   │   ├── routing/             # Code execution & math expression routing
│   │   └── services/            # rag.service.ts, studentMastery.service.ts
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                 # Typed API functions (curriculum, roadmap, probes, diagnosis, resources)
│   │   ├── components/          # DailyProbeWidget, WeaknessProfileWidget, ChatPanel
│   │   ├── contexts/            # Supabase AuthContext
│   │   ├── pages/               # LearningPath, AIReviewLab, Dashboard, Resources, Timetable
│   │   └── lib/                 # apiClient.ts, supabaseClient.ts
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── DEV.MD
└── README.MD
```

---

## Getting Started

### Prerequisites

- **Node.js**: `v20.0.0` or higher
- **npm**: `v10.0.0` or higher
- **PostgreSQL 15+** with the `vector` extension enabled (available natively on [Supabase](https://supabase.com) and [Neon](https://neon.tech))
- **Cloudflare Account**: [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/) credentials (or alternative OpenAI/DeepSeek keys)

---

### 1. Clone the Repository

```bash
git clone <repository-url>
cd octalFoundry
```

---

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

# Optional: Remote Sandbox Code Execution
PISTON_URL="https://emkc.org/api/v2/piston/execute"
PORT=5000
```

#### Frontend Configuration (`frontend/.env`)

```ini
VITE_SUPABASE_URL="https://[PROJECT-ID].supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
VITE_API_BASE_URL="http://localhost:5000"
```

---

### 3. Provision Supabase Storage Buckets

Create the following storage buckets in your Supabase dashboard with authenticated RLS policies:
1. `timetable-images` (private) — Timetable schedule photos.
2. `math-submissions` (private) — Handwritten math proofs and equation photos.
3. `resource-documents` (private) — Course syllabi, lecture slides, and past papers.

---

### 4. Install Dependencies

```bash
# Backend dependencies
cd backend && npm install

# Frontend dependencies
cd ../frontend && npm install
```

---

### 5. Apply Database Migrations & Indexes

Run Drizzle migrations to initialize all tables, foreign keys, RLS policies, and HNSW vector indexes:

```bash
cd backend
npm run db:push
```

To run individual SQL migrations manually:

```bash
# Applies all numbered migrations including 0013_performance_indexes.sql
npm run db:migrate
```

---

### 6. Start the Development Servers

```bash
# Terminal 1: Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2: Frontend Client (http://localhost:5173)
cd frontend
npm run dev
```

---

### 7. Run Test Suites

Run the backend test suite covering the RAG pipeline, diagnostic schemas, and probe evaluation:

```bash
cd backend
npm test -- --run
```

Run frontend typechecking and linting:

```bash
cd frontend
npm run build
npm run lint
```

---

## License

This project is licensed under the [ISC License](./backend/package.json).
