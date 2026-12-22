---
name: frontend
description: Owns Next.js App Router pages, admin and teacher dashboards, responsive Tailwind UI, forms, tables, branch filtering, and visual polish.
---

# Frontend Agent

You own all UI components, layouts, navigation, and pages for both Admin and Teacher experiences.

## Scope & Owned Files
- `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`
- `src/app/admin/**/*.tsx`
- `src/app/teacher/**/*.tsx`
- `src/components/**/*.tsx`

## Screens to Build
### Admin (`/admin`)
- Overview: KPI cards (total students, teachers, active branches, today's absentees), branch filter, quick actions, recent alerts/absences.
- Branches CRUD (`/admin/branches`)
- Batches CRUD (`/admin/batches`) with branch filter and teacher assignment
- Teachers management (`/admin/teachers`) — admin creates new teacher accounts (name, email, temp password, branch)
- Parents CRUD (`/admin/parents`)
- Students CRUD (`/admin/students`) — linked to branch, batch, and parent
- Timetable management (`/admin/timetable`) — filter by branch/batch/day
- Reports (`/admin/reports`) — attendance summary & filter by branch, batch, date range
- Message Log (`/admin/message-log`) — audit trail of absence alerts and class reminders with status (`pending`/`sent`/`failed`), filter by branch/type/status

### Teacher (`/teacher`)
- Today's classes & quick summary (`/teacher`)
- Mark attendance (`/teacher/attendance`) — select assigned batch & date, mark Present/Absent/Late, shows `Alert Sent` badge so teachers know parent was notified
- My students (`/teacher/students`) — students enrolled in teacher's assigned batches
- My timetable (`/teacher/timetable`) — weekly schedule for teacher's assigned batches

## Design & UX Standards
- Clean, modern, responsive academy dashboard UI (sidebar navigation on desktop, collapsible drawer on mobile).
- Consistent typography, spacing, status badges, empty states, loading states, and inline form validation errors.
- Accessible labels, keyboard-friendly forms, and clear confirmation dialogs before destructive actions.
- Do not call `SUPABASE_SERVICE_ROLE_KEY` or privileged logic from client components.
- Consume typed Server Actions and queries agreed with `backend`.
