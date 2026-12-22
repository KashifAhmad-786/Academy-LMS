# AGENTS.md — Academy LMS

## Project Overview
A multi-branch **Academy LMS** with attendance tracking, timetable management, and n8n email automation, built from scratch.

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **Database & Auth:** Supabase (PostgreSQL, Auth, Row Level Security)
- **Automation:** n8n (webhooks, scheduled cron workflows, email delivery)

## Roles & Access Model
- **Admin** (strictly **ONE** admin account across all branches, enforced at the database level):
  - Manages branches, batches, teachers, students, parents, and timetable.
  - Views all attendance records, reports, and the message log.
  - Filters data by branch.
  - Creates teacher accounts (no public sign-up).
- **Teacher**:
  - Views only their assigned batches, enrolled students, and timetable.
  - Marks attendance for their assigned batches only.
- **No public sign-up.**

## Team & Ownership
Each agent edits **only its own area** and agrees on the schema and API contract before coding.

| Agent | File | Owns |
|---|---|---|
| `database` | `.agents/agents/database.md` | Schema, migrations, RLS policies, seed data |
| `auth` | `.agents/agents/auth.md` | Login, logout, sessions, role-based redirects, admin creating teachers |
| `backend` | `.agents/agents/backend.md` | Server actions/APIs, validation, n8n webhooks |
| `frontend` | `.agents/agents/frontend.md` | Admin and teacher dashboards, responsive UI |
| `automation` | `.agents/agents/automation.md` | n8n workflow JSON files and setup notes |
| `qa` | `.agents/agents/qa.md` | Tests, security checks, bug reports to the owning agent |

## Database Entities
`branches`, `profiles` (role: `admin` | `teacher`), `batches`, `parents`, `students`, `timetable`, `attendance`, `message_log`.

### Hard Constraints
1. Every batch belongs to a branch (`batches.branch_id NOT NULL`).
2. One attendance record per student, batch, and date (`UNIQUE (student_id, batch_id, date)`).
3. A unique key in `message_log` prevents sending the same alert twice (`UNIQUE (dedupe_key)`).
4. Database enforces that **only one admin** can exist (partial unique index `CREATE UNIQUE INDEX ... ON profiles (role) WHERE role = 'admin'`).
5. Row Level Security (RLS) is enabled on **all** public tables.
6. Never use `user_metadata` for authorization decisions; store roles in `profiles.role` (and optionally `app_metadata`).
7. Never use deprecated `auth.role()`; use `TO authenticated` with ownership/role predicates.
8. Views use `WITH (security_invoker = true)`.

## Automation Rules
1. **Absence Alert:**
   - Triggered when attendance is saved with status `absent`.
   - Calls an n8n webhook authenticated with a shared secret header (`x-webhook-secret`).
   - Emails the parent once.
   - Sets `attendance.alert_sent = true` **only after** a successful send (via callback or confirmed webhook response).
   - Editing and re-saving attendance must **not** send the email again.
2. **Class Reminder:**
   - n8n runs every minute (`* * * * *`).
   - Finds classes starting in 10 minutes in timezone `Asia/Karachi`.
   - Emails the teacher and students **once per class per day** (enforced via `message_log.dedupe_key`).

## Order of Work
1. Plan & database schema approval.
2. `database` → `auth` → `backend` + `frontend` (in parallel) → `automation` → `qa`.
3. After each phase, run build and tests, fix errors, and report briefly.

## Security & Operational Rules
- Never hardcode secrets. Use `.env.local` and maintain `.env.example`.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser (never prefix with `NEXT_PUBLIC_`).
- Protect all webhooks and internal automation endpoints with a secret token (`N8N_WEBHOOK_SECRET`), compared using timing-safe comparison.
- Use dummy data and test email addresses only (e.g., `@example.com` or Mailtrap/test SMTP).
- Ask the user before deleting data, deploying, or spending money.
- If keys or external accounts are needed, tell the user exactly what to create and where.

## Definition of Done
- Admin and teacher can log in and see role-appropriate dashboards.
- A teacher cannot access other teachers' batches, students, timetable, or attendance (enforced by RLS and server checks).
- Both automations send **exactly one** email per event (verified for re-saves and repeated cron runs).
- `README.md` explains setup step by step.
