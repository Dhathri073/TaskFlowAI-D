# Architecture

## System shape

TaskFlow AI uses a local-first modular monolith sized for a five-person, one-week project:

```text
React + Vite browser UI
        | JSON over HTTP (/api/v1)
FastAPI app (API routes -> module services)
        |                         |
SQLite via SQLAlchemy        Ollama local model
        |
Agent orchestrator -> typed public service/tool interfaces
```

The agent/planner, tasks, calendar, email, notes, memory, reminders, and approvals are separate modules in one backend process. This avoids distributed-service overhead while preserving ownership boundaries. Module internals are private; integration uses the service contracts in `INTEGRATION_CONTRACTS.md`.

## Request and data flow

1. The React app sends a JSON request to a versioned FastAPI route.
2. The API validates it with Pydantic and dispatches to the owning module service.
3. Module services read/write SQLite through the shared SQLAlchemy setup. The owner defines its models and business rules; shared database bootstrap is coordinated by Member 5.
4. For natural-language requests, the agent module uses the configurable Ollama service and may use LangGraph/LangChain for multi-step orchestration. Model output is treated as untrusted input and validated before calling another module.
5. Services return typed results; API routes serialize the common response envelope. The frontend displays module results and pending actions.

The LLM is not the source of truth for task or calendar data and does not directly write to the database or call external providers. Each module owns its data and behavior.

## Human approval workflow

Email send and calendar create/update/cancel are protected side effects:

1. Owning module captures the immutable proposed action and payload in an approval request.
2. API returns a pending approval ID; no send/calendar mutation occurs.
3. UI renders the exact proposal and asks for explicit user approval or rejection.
4. Approval module records a one-time decision. The owning module applies only an approved proposal, at most once, then records it as applied.
5. Rejected, pending, or expired proposals perform no side effect. A changed proposal requires a new approval.

Approval is never inferred from agent confidence, preferences, or a natural-language request. Development does not connect real email/calendar accounts.

## Module communication

Member 1's agent calls Member 2's task/calendar, Member 3's email/notes, and Member 4's memory/reminder/approval services through typed public interfaces. Member 5 owns HTTP wiring, the shared frontend API client, and cross-module testing. See the integration contract for signatures, endpoints, payloads, and status codes.

