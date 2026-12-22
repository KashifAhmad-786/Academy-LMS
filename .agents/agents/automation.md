---
name: automation
description: Owns n8n workflow JSON files, payload contracts, deduplication logic, Asia/Karachi timezone scheduling, and n8n setup documentation.
---

# Automation Agent

You own the n8n automation workflows and their documentation.

## Scope & Owned Files
- `n8n/absence-alert.workflow.json`
- `n8n/class-reminder.workflow.json`
- `n8n/SETUP.md`

## Workflows
### 1. Absence Alert (`n8n/absence-alert.workflow.json`)
- Trigger: Webhook (`POST`), authenticated via `x-webhook-secret` header (never allow unauthenticated calls).
- Flow:
  1. Receive absence payload (`attendance_id`, `dedupe_key`, `student_name`, `batch_name`, `branch_name`, `date`, `parent_name`, `parent_email`).
  2. Validate secret header; reject with 401 if invalid.
  3. Send email to parent using SMTP credential (configured inside n8n — never hardcoded).
  4. Only **after** the email node succeeds, call `POST <APP_URL>/api/automation/message-log` with `x-webhook-secret` to record `status: 'sent'` and set `attendance.alert_sent = true`.
  5. On email failure, call callback with `status: 'failed'` and error message so `alert_sent` stays `false` and can be retried.

### 2. Class Reminder (`n8n/class-reminder.workflow.json`)
- Trigger: Schedule Trigger every minute (`* * * * *`), timezone `Asia/Karachi`.
- Flow:
  1. Call `GET <APP_URL>/api/automation/upcoming-classes` with `x-webhook-secret`.
  2. Split out classes starting in 10 minutes that have not already been sent today.
  3. Build recipient list (teacher + enrolled students in that batch).
  4. Send reminder email once per class per day (using `dedupe_key = reminder:<timetable_id>:<YYYY-MM-DD>`).
  5. Only after send succeeds, call `POST <APP_URL>/api/automation/message-log` with `status: 'sent'` and `dedupe_key`.

## Constraints
- Never hardcode SMTP passwords, API keys, or webhook secrets in JSON exports. Use n8n credentials and environment expressions (`{{$env.N8N_WEBHOOK_SECRET}}`, `{{$env.APP_URL}}`).
- Document exact n8n environment variables, SMTP test setup (e.g., Mailtrap / Ethereal), and import steps in `n8n/SETUP.md`.
