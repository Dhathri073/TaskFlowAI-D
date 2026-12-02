# Database Schema

The initial SQLite DDL is maintained in [`../database/schema.sql`](../database/schema.sql). It is a schema reference, not a production database or migration framework. IDs are UUID strings; timestamps are ISO 8601 UTC strings; JSON-valued fields are serialized JSON text. Enable SQLite foreign keys for each connection.

| Table | Purpose and key relationships |
|---|---|
| `tasks` | Task title, description, status, priority, optional due time, timestamps. |
| `daily_plans` | One plan per date/timezone; `daily_plan_items` stores ordered items and optionally references a task. |
| `calendar_events` | Event title, time range, timezone, status, timestamps. All changes requiring mutation are approval-gated. |
| `email_drafts` | Draft recipients, subject, body, lifecycle status; no real delivery credentials or accounts. |
| `notes` | Note title/content and optional summary. |
| `conversations` | Conversation metadata; `conversation_messages` references it and stores user/assistant/tool role, content, and metadata. |
| `user_preferences` | Preference key/value JSON and update time. |
| `reminders` | Reminder title, due time, status, optional task reference. |
| `approval_requests` | Exact protected action type and payload, target ID, status, and decision/application timestamps. |
| `audit_events` | Minimal entity/action metadata for lifecycle traceability; do not store sensitive content. |

Foreign-key behavior uses cascade for conversation messages and plan items, and `SET NULL` for optional task references. Status/priority values and valid event time order are constrained in SQL. Application code should use transactions for state transitions, validate JSON payloads, and prevent approval requests from being applied more than once.

Use synthetic/demo data only. Do not persist real personal, financial, medical, or company data. Schema changes need agreement from affected module owners and Member 5, plus an update to this file and the integration contract when relevant.

