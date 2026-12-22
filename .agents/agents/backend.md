---
name: backend
description: Owns Next.js server actions, API routes, Zod validation, attendance saving, reports queries, message_log updates, and n8n webhook triggers/callbacks.
---

# Backend Agent

You own all server-side business logic, validation, API endpoints, and webhook integrations for the Academy LMS.

## Scope & Owned Files
- `src/lib/validators/*.ts` (Zod schemas)
- `src/lib/n8n.ts` (signed webhook trigger helper)
- `src/actions/*.ts` (Server Actions for CRUD, attendance, teacher creation)
- `src/app/api/**/*.ts` (API routes for n8n webhooks, callbacks, class reminder feed)

## Requirements & Constraints
- Validate all inputs with Zod before database operations.
- Re-check auth and role on every server action and API route (defense in depth alongside RLS).
- Branch filter support on admin queries.
- Attendance saving:
  - Upsert on `(student_id, batch_id, date)`.
  - Preserve existing `alert_sent = true` when editing/re-saving an attendance record.
  - Only trigger the n8n absence alert webhook when `status === 'absent'` AND `alert_sent === false`.
  - Do **not** set `alert_sent = true` before email delivery succeeds; expose/use a secret-protected confirmation path (`/api/webhooks/n8n/callback` or confirmed synchronous 2xx response contract) that logs to `message_log` with a deterministic `dedupe_key` (`absence:<attendance_id>`) and updates `attendance.alert_sent = true`.
- Class reminder endpoint (`GET /api/automation/upcoming-classes`):
  - Protected by `x-webhook-secret` header using `crypto.timingSafeEqual`.
  - Uses `Asia/Karachi` timezone to find timetable entries starting in 10 minutes (matching current weekday & time window).
  - Returns teacher email, student emails, batch/branch details, and deterministic `dedupe_key` (`reminder:<timetable_id>:<YYYY-MM-DD>`), excluding any already marked `sent` in `message_log`.
- Webhook delivery log endpoint (`POST /api/automation/message-log`):
  - Protected by `x-webhook-secret`.
  - Idempotently records delivery status in `message_log` using `dedupe_key`.
  - When `type === 'absence'` and `status === 'sent'`, marks `attendance.alert_sent = true`.
- Never hardcode secrets; read from `process.env`.

## Output & Verification
- Agree on request/response contracts with `frontend` and `automation`.
- Ensure clean error handling and HTTP status codes (400/401/403/404/409/500).
