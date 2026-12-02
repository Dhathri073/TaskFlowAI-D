# Backend scaffold

FastAPI application and owner-specific module placeholders:

- `app/main.py`, `app/config.py`, `app/database.py`, `app/dependencies.py`: shared startup/configuration/database integration (Member 5)
- `app/api/` and `app/shared/`: shared API and response primitives (Member 5)
- `app/agent/`: Member 1; `app/tasks/` and `app/calendar/`: Member 2
- `app/email/` and `app/notes/`: Member 3
- `app/memory/`, `app/reminders/`, and `app/approvals/`: Member 4
- `tests/`: feature-specific placeholders; replace skips with meaningful tests as features are implemented

Install dependencies from repository root with `python -m pip install -r requirements.txt`, copy `.env.example` to `.env`, then run `uvicorn app.main:app --reload --app-dir backend`. Interfaces are documented in the root `INTEGRATION_CONTRACTS.md`. The application features are intentionally not implemented.
