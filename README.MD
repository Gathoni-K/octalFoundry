# OCTAL FOUNDRY V.1.

##  About The Project
**Octal Foundry** is an intelligent, schedule-aware, locally-sovereign learning platform designed to bridge Africa's competency gap. 

African university students often graduate with theoretical knowledge but lack hands-on capability. Octal Foundry solves this by embedding directly into a student's actual formal academic calendar, finding the "white space" in their timetable, and delivering Socratic AI-driven tutoring exactly when they have free time.

**Phase 1 (MVP) Focus:**
- Strict milestone-based progression (Gatekeeper Logic)
- Socratic AI tutoring via Gemini API
- Timetable-aware study scheduling
- Data collection for the Kenyan Education Dataset (Knowledge Tracing)

##  Tech Stack
- **Backend:** Node.js, Express, TypeScript
- **Database:** PostgreSQL with Drizzle ORM
- **AI Integration:** Google Gemini API (Streaming)
- **Frontend:** React, Vite, TypeScript, Tailwind CSS

##  Setup History (For the Dev Team)
This monorepo was scaffolded using the following steps:

**1. Backend Setup:**

    npm init -y
    npm install express cors dotenv @google/genai drizzle-orm pg
    npm install -D typescript ts-node nodemon @types/node @types/express @types/cors drizzle-kit @types/pg
    npx tsc --init


**2. Frontend Setup:**

    npm create vite@latest client -- --template react-ts


**3. Root Formatting (Prettier):**

    npm install -D prettier

*(A `.prettierrc` file is included at the root to enforce strict code formatting across the team).*