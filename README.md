# TaskFlow AI — Autonomous Personal Productivity Agent

TaskFlow AI is a local-first assistant that interprets natural-language instructions and coordinates planning, tasks, calendar events, email drafts, notes, preferences, and reminders. This repository is the **foundation scaffold**; feature logic is intentionally not implemented.

## Planned capabilities

- Understand natural-language requests and generate prioritised daily plans.
- Manage task status and deadlines; view calendar availability and propose changes.
- Draft emails and create/summarise notes.
- Store user preferences and create reminders.
- Require explicit approval before sending email or creating, updating, or cancelling calendar events.

## Stack and architecture

- Python 3.11+, FastAPI, Pydantic, SQLAlchemy, SQLite
- React, Vite, JavaScript, CSS
- Ollama local LLM; LangGraph/LangChain only where useful
- Pytest and GitHub

The backend is a modular monolith. Module owners expose typed service contracts; the agent calls those contracts instead of reaching into private module code. See [architecture overview](docs/architecture.md), [project guidelines](PROJECT_GUIDELINES.md), [integration contracts](INTEGRATION_CONTRACTS.md), and [database schema](docs/DATABASE_SCHEMA.md).

## Folder overview

- `backend/app/` — FastAPI entry point, shared setup, and owner-specific modules
- `backend/tests/` — module test placeholders
- `frontend/` — Vite/React app and component placeholders
- `database/schema.sql` — initial SQLite DDL (not a production database)
- `docs/` — architecture, API, database, testing, and collaboration docs

## Prerequisites

- Python 3.11+
- Node.js 20+ and npm
- Git
- Ollama (optional until model integration is implemented)

Use synthetic/demo data only. Do not connect real email/calendar accounts or use real personal, financial, medical, or company data.

## Setup

### Backend

From the repository root in PowerShell:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item backend\.env.example backend\.env
```

Run the scaffold:

```powershell
uvicorn app.main:app --reload --app-dir backend
```

The app is only an entry-point placeholder until the team implements routes. Keep local settings in `backend/.env`; never commit it.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

The Vite/React entry and components are placeholders; the UI owner wires them to the shared API contracts.

### Ollama

Install Ollama from its official distribution, start the local service, and pull an available model, for example:

```powershell
ollama pull llama3.1:8b
```

Model size and availability depend on local hardware. Keep model name and service URL configurable; do not use paid APIs.

### SQLite schema

`database/schema.sql` is an initial schema reference. When SQLite CLI is installed, apply it to a disposable local database with:

```powershell
sqlite3 .\taskflow.db ".read .\database\schema.sql"
```

Local database files are ignored by Git. Coordinate schema changes with the integration owner.

## GitHub collaboration

Use `main` as the integration branch and work on separate feature branches:

- `feature/ai-agent-planner`
- `feature/task-calendar`
- `feature/email-notes`
- `feature/memory-reminders`
- `feature/ui-integration-testing`

Read [TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) and [PROJECT_GUIDELINES.md](PROJECT_GUIDELINES.md). Open focused pull requests to `main`; coordinate shared contract and schema changes before implementation. Do not commit, push, or publish secrets, real data, or local databases.
