# Project Guidelines

## Overview and objectives

TaskFlow AI is a local-first personal productivity assistant for natural-language planning, task/deadline management, calendar proposals, email drafts, notes, preferences, and reminders. In one week, target a small working demonstration with stable module boundaries rather than a production-grade autonomous agent.

The agent coordinates modules but does not own their business rules. Email sending and calendar create/update/cancel actions require explicit user approval tied to the exact proposed action. Development and tests use fictional data only; never use real personal, financial, medical, or company data.

## Technology stack

| Concern | Choice |
|---|---|
| Backend | Python 3.11+, FastAPI, Pydantic, SQLAlchemy |
| Database | SQLite |
| Frontend | React, Vite, JavaScript, CSS |
| Local LLM | Ollama; model and URL are configurable |
| Orchestration | LangGraph or LangChain only where a multi-step workflow needs it |
| Tests | Pytest for backend; frontend tests may be added when needed |
| Collaboration | Git and GitHub, branches per owner, pull requests to `main` |

Avoid paid APIs/services and unnecessary infrastructure for this one-week project. The demo is local-only without authentication; bind development servers to localhost and do not connect real user accounts.

## Architecture and conventions

Use one FastAPI process and one SQLite database with module boundaries. HTTP routes translate input/output; module services own business logic; the agent calls only documented service functions. Frontend calls the shared API client and does not duplicate backend rules.

- Python: `snake_case` modules/functions/variables; `PascalCase` classes and Pydantic models; type public interfaces.
- JavaScript/React: `PascalCase` component names, `camelCase` functions and variables; use JSX and CSS modules/global styles as agreed.
- API paths use `/api/v1/` and lowercase resource names; JSON keys use `camelCase`.
- UUID strings identify entities. Datetimes use ISO 8601 UTC strings ending in `Z`; calendar records also retain an IANA timezone.
- Use explicit request/response schemas and shared error shapes from `INTEGRATION_CONTRACTS.md`; don't silently swallow errors.
- Keep secrets and local configuration in `.env`, never commit it. `.env.example` contains placeholders only. Ignore SQLite DBs and generated artifacts.
- Keep PRs small, test changes, avoid unrelated formatting, and update shared contracts/schema when interfaces change.

## Folder ownership and team responsibilities

| Member | Owns | Responsibilities |
|---|---|---|
| 1 — AI Agent & LLM Planner | `backend/app/agent/` | Natural-language understanding, local LLM adapter, orchestration, task decomposition, prioritisation, daily planning, tool selection and calls. Calls other owners' public contracts only. |
| 2 — Task & Calendar | `backend/app/tasks/`, `backend/app/calendar/` | Task CRUD/deadlines/status; calendar event availability and conflict checks; all calendar writes are proposals through approvals. |
| 3 — Email & Notes | `backend/app/email/`, `backend/app/notes/` | Email drafts/interfaces and note create/edit/summarise. Email send is approval-gated and never bypasses the approval service. |
| 4 — Memory & Reminders | `backend/app/memory/`, `backend/app/reminders/`, `backend/app/approvals/` | Preference storage/retrieval, reminder creation/scheduling/notifications, and shared approval request/decision lifecycle. |
| 5 — UI, Integration & Testing | `frontend/`, `backend/app/main.py`, `backend/app/api/`, `backend/app/config.py`, `backend/app/database.py`, `backend/app/dependencies.py`, `backend/app/shared/`, `backend/tests/` | React app, chat/dashboard/plan displays, shared integration, app wiring and cross-module tests. Members 1–4 maintain module unit tests. |

**Shared-file rule:** Member 5 coordinates changes to backend entry point, API routing/schemas, database bootstrap, shared primitives, frontend app integration, schema SQL, and root requirements. Get agreement from affected owners before editing shared files. Update the contract/schema and implementation together. Other members avoid editing another owner's module internals; request an interface change instead.

## GitHub workflow

- Keep `main` as the integration branch. Suggested branches: `feature/ai-agent-planner`, `feature/task-calendar`, `feature/email-notes`, `feature/memory-reminders`, `feature/ui-integration-testing`.
- Use short, descriptive commit subjects, e.g. `feat(tasks): add task request schema`, `test(calendar): cover approval proposal contract`, `docs: clarify module ownership`. Conventional prefixes: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`.
- Push only your branch; create a pull request to `main`, link any related work, describe contract/schema changes, and request review from affected owners.
- Member 5 coordinates integration and final merges after checks and reviews. Nobody pushes/commits/publishes the foundation automatically.
- Never force-push shared branches, commit secrets, real user data, local databases, or generated files.

## One-week start checklist

1. All five members clone the repository, read this file and `INTEGRATION_CONTRACTS.md`, and agree on the first demo scenario.
2. Each member creates their suggested branch and works only in the ownership paths above.
3. Members 1–4 confirm their service signatures/request/response examples with Member 5 before building callers.
4. Member 5 wires shared entry points and tests only after module owners expose the agreed interfaces.
5. Review and merge thin PRs frequently; validate both email and calendar approval paths with synthetic data before the demo.

