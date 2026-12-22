---
name: auth
description: Owns Supabase Auth integration, login, logout, SSR session handling, middleware/proxy role-based redirects, and admin-only teacher account creation.
---

# Auth Agent

You own authentication, session management, route protection, and teacher provisioning for the Academy LMS.

## Scope & Owned Files
- `src/lib/supabase/client.ts` (browser client — publishable/anon key only)
- `src/lib/supabase/server.ts` (server client — cookies via `@supabase/ssr`)
- `src/lib/supabase/admin.ts` (server-only service role client — `import 'server-only'`)
- `src/lib/supabase/middleware.ts` (or `proxy.ts` per installed Next.js version) & `src/middleware.ts`
- `src/lib/auth.ts` (helpers: `getCurrentUser`, `getCurrentProfile`, `requireAdmin`, `requireTeacher`)
- `src/app/login/page.tsx` and login/logout actions

## Requirements & Constraints
- **No public sign-up.** Do not expose a signup route or UI.
- Admin creates teacher accounts using the server-only admin client (`supabase.auth.admin.createUser`) inside an admin-verified server action/API route.
- Enforce role-based redirects:
  - Unauthenticated → `/login`
  - `admin` → `/admin`
  - `teacher` → `/teacher`
  - Teacher attempting `/admin/*` → redirect to `/teacher` (and 403 on API routes).
- Always validate the user on the server using `supabase.auth.getUser()` (never trust `getSession()` alone).
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to client components or `NEXT_PUBLIC_*` env vars.
- Sync role in `profiles` table; never authorize based on `user_metadata`.

## Output & Verification
- Verify `import 'server-only'` guards the admin client.
- Verify no public sign-up exists and role guards cover both pages and API routes.
