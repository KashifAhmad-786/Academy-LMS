# Academy LMS

A multi-branch **Academy LMS** built from scratch with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Supabase (PostgreSQL, Auth, Row Level Security)**, and **n8n** email automation.

## Key Features
- **Single Admin Enforcement:** Strictly one `admin` account across all branches enforced at the PostgreSQL level via a partial unique index (`profiles_only_one_admin_idx`).
- **Role-Based Access & RLS:**
  - **Admin** manages branches, batches, teachers (account creation with no public sign-up), parents, students, timetable, attendance reports, and the message log with branch filtering.
  - **Teacher** views only their assigned batches, enrolled students, and timetable, and marks attendance only for their assigned batches (enforced by both server checks and Postgres RLS).
- **Idempotent n8n Automations:**
  - **Absence Alert:** Fires a signed webhook when attendance is saved as `absent` and `alert_sent = false`. Sets `alert_sent = true` **only after** n8n confirms email delivery via `/api/automation/message-log`. Re-saving does not re-send.
  - **Class Reminder:** n8n polls `/api/automation/upcoming-classes` every minute (`* * * * *`) in `Asia/Karachi`, emailing teachers and students once per class per day (deduplicated via `message_log.dedupe_key`).

---

## Step-by-Step Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase Database
1. Create a Supabase project (or start local Supabase with the CLI).
2. Open the **SQL Editor** in your Supabase Dashboard (or use `supabase db push` if the CLI is installed).
3. Run [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql).
4. Optional dummy seed data: run [`supabase/seed.sql`](supabase/seed.sql) (uses `@example.com` emails only).
   - On hosted Supabase, create `admin@example.com`, `teacher.ali@example.com`, and `teacher.sara@example.com` under **Authentication → Users** first (with your chosen password), then re-run `supabase/seed.sql`.
5. Optional verification: run [`supabase/tests/rls_checks.sql`](supabase/tests/rls_checks.sql) to confirm single-admin, unique constraints, and RLS isolation (runs inside a transaction and rolls back cleanly).

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

APP_URL=http://localhost:3000
N8N_ABSENCE_WEBHOOK_URL=http://localhost:5678/webhook/absence-alert
N8N_WEBHOOK_SECRET=replace-with-a-long-random-secret
APP_TIMEZONE=Asia/Karachi
```

> **Security:** Never commit `.env.local` and never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`.

### 4. Configure n8n Email Automation
Follow [`n8n/SETUP.md`](n8n/SETUP.md) to import:
- `n8n/absence-alert.workflow.json`
- `n8n/class-reminder.workflow.json`

Use a test SMTP service (e.g., Mailtrap or Ethereal) and matching `N8N_WEBHOOK_SECRET`.

### 5. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). You will be redirected to `/login`.

### 6. Build & Test
```bash
npm run typecheck
npm test
npm run build
```

---

## Project Structure
- `supabase/migrations/0001_initial_schema.sql` — Tables, constraints, indexes, private helper functions, RLS policies, and `attendance_summary_view`.
- `supabase/seed.sql` — Idempotent dummy seed data (`@example.com`).
- `supabase/tests/rls_checks.sql` — Constraint & RLS isolation test script.
- `src/lib/supabase/` — Browser, SSR server, middleware, and server-only admin Supabase clients.
- `src/actions/` — Server Actions for auth, admin CRUD, and attendance saving.
- `src/app/api/automation/` — Secret-protected endpoints for n8n (`upcoming-classes`, `message-log`).
- `src/app/admin/` — Admin dashboard, CRUD pages, timetable, reports, and message log.
- `src/app/teacher/` — Teacher dashboard, attendance marking, students, and timetable.
- `n8n/` — Ready-to-import n8n workflows and setup guide.
- `tests/core.test.ts` — Unit & contract tests for idempotency, timezone logic, webhook auth, and Zod schemas.
