# Octal Foundry - Backend Services

This directory contains the backend application for Octal Foundry, built using Node.js, Express, TypeScript, and Drizzle ORM.

## Directory Structure
To maintain a scalable and organized codebase, please adhere to the following directory structure inside `src/`:

* **`src/routes/`**: API route definitions. These files should remain lightweight, strictly mapping endpoints (e.g., `/api/timetable`) to their respective controllers.
* **`src/controllers/`**: Core business logic. This is where request data is processed, calculations are performed, and responses are formatted before being sent back to the client.
* **`src/services/`**: External API integrations. Any logic that communicates with outside systems, including the Gemini AI streaming and prompt handling, belongs here.
* **`src/middlewares/`**: Request validation and interception. This folder contains security checks, authentication logic, and the Gatekeeper system that enforces milestone progression rules.
* **`src/db/`**: Database configuration and architecture. This includes the PostgreSQL connection setup (`index.ts`) and the Drizzle table definitions (`schema.ts`).

## Development Guide
Ensure you have run `npm install` prior to starting the server.

To start the local development server:

    npm run dev

*(The server is configured to restart automatically upon file saves).*