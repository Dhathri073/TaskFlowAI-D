# Testing Strategy

Testing is staged because this repository contains scaffold placeholders, not completed features. A placeholder test is explicitly skipped until its module is implemented; it is not evidence that the feature passes.

## Ownership and levels

- Members 1–4 add unit tests for their owned services and schemas under `backend/tests/` or module-specific test files.
- Member 5 owns cross-module/API integration tests and the end-to-end demo flow.
- Use synthetic fixtures only. Do not connect real email, calendar, or user accounts.
- Unit tests should exercise validation, lifecycle transitions, and error paths without requiring Ollama.
- Integration tests should use a temporary SQLite database and test clients, with external/model calls stubbed.
- Add a separate opt-in local Ollama smoke check only after the LLM adapter exists; do not make standard tests depend on an external service.

## Required acceptance checks before demo

1. Agent routes valid intent through the documented module interfaces.
2. Task create/list/update/delete validation and persistence are covered.
3. Calendar reads are read-only; create/update/cancel proposals stay unapplied until explicit approval.
4. Email draft creation does not send; send proposal remains unsent until explicit approval.
5. Rejected, pending, duplicate, or changed approval requests cannot apply a protected operation.
6. Preferences, reminders, notes, and conversation history use synthetic data and round-trip correctly.
7. Common response and error envelopes match `INTEGRATION_CONTRACTS.md`.

Run backend tests from repository root after installing requirements:

```powershell
pytest backend\tests -q
```

Skip markers on untouched placeholder test modules should be removed only when real tests replace them. Add frontend checks/scripts as UI work lands; do not report the unimplemented scaffold itself as feature-tested.

