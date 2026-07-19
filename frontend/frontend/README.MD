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