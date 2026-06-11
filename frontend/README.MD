<<<<<<< HEAD
# Octal Foundry - Frontend Application

This directory contains the user interface for Octal Foundry, developed using Vite, React, and TypeScript.

## Directory Structure
To ensure the frontend remains modular and maintainable, please follow this organizational structure inside `src/`:

* **`src/pages/`**: Primary application views. Files here represent full screens (e.g., Timetable Input, Milestone Dashboard) and typically correspond to distinct routing paths in the application.
* **`src/components/`**: Reusable interface elements. Any UI component utilized across multiple pages, such as buttons, input fields, or chat interfaces, should be stored here.
* **`src/hooks/`**: Custom React state logic. Shared state management and side effects, such as the logic required to manage the AI chat stream, belong in this directory.
* **`src/utils/`**: Helper functions. This folder is for pure TypeScript/JavaScript functions that do not involve UI rendering, such as date formatting or mathematical calculations.
* **`src/assets/`**: Static resources. This includes all application images, icons, and custom typography.

## Development Guide
Ensure you have run `npm install` prior to starting the environment.

To start the local development server:

    npm run dev

*(This will initialize the Vite development server with hot-module replacement).*
=======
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
>>>>>>> 54f0a43d8a1bd4d0e8e55a11016e4ed95efd9faa
