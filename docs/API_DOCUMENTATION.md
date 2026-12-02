# API Documentation

The canonical interface reference is [`../INTEGRATION_CONTRACTS.md`](../INTEGRATION_CONTRACTS.md). All application routes use `/api/v1`, JSON with `camelCase` properties, UUID string identifiers, and ISO 8601 UTC timestamps.

## Common envelopes

Success:

```json
{"data": {}, "requestId": "uuid"}
```

Error:

```json
{"error":{"code":"VALIDATION_ERROR","message":"Readable summary","details":[]},"requestId":"uuid"}
```

## Endpoint groups

- Agent: `POST /agent/chat`
- Tasks: `GET|POST /tasks`, `PUT|DELETE /tasks/{task_id}`
- Calendar: `GET|POST /calendar/events`, `PUT /calendar/events/{event_id}` (write proposals require approval)
- Email: `POST /email/draft`, `POST /email/draft/{draft_id}/send-request`
- Notes: `GET|POST /notes`, `PUT /notes/{note_id}`, `POST /notes/{note_id}/summary`
- Memory: `GET|POST /memory/preferences`
- Reminders: `GET|POST /reminders`
- Approvals: `GET /approvals/{approval_id}`, `POST /approvals/{approval_id}/approve`, `POST /approvals/{approval_id}/reject`

The approval IDs returned for email send and calendar mutation proposals must be shown to the user. Approval/rejection endpoints accept an optional `decisionNote`; lifecycle transitions are one-time. A pending/rejected/expired action must never cause a side effect.

