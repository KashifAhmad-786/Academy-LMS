-- =============================================================================
-- Academy LMS — Initial Schema Migration (0001_initial_schema.sql)
-- =============================================================================
-- Enforces:
--   - Single admin across all branches (partial unique index on profiles)
--   - Every batch belongs to a branch (batches.branch_id NOT NULL)
--   - One attendance record per (student_id, batch_id, date)
--   - Unique dedupe_key on message_log to prevent duplicate alerts/reminders
--   - RLS enabled on ALL 8 public tables with least-privilege GRANTs
--   - Non-exposed `private` schema for SECURITY DEFINER helpers & triggers
--   - No deprecated auth.role() and no user_metadata authorization
--   - (select auth.uid()) initPlan caching in RLS policies
--   - Reporting view created WITH (security_invoker = true)
-- =============================================================================

-- Ensure pgcrypto is available for gen_random_uuid() (built-in on PG 13+, safe to keep)
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Non-exposed `private` schema for helper functions & trigger functions
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon;

-- Reusable updated_at trigger function
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tables in `public`
-- -----------------------------------------------------------------------------

-- 2.1 branches
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  address text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'teacher')),
  full_name text not null,
  email text not null unique,
  phone text,
  branch_id uuid references public.branches(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Hard constraint: strictly ONE admin across all branches
create unique index if not exists profiles_only_one_admin_idx
  on public.profiles (role)
  where role = 'admin';

-- 2.3 batches
create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete restrict,
  teacher_id uuid references public.profiles(id) on delete set null,
  name text not null,
  subject text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint batches_branch_name_unique unique (branch_id, name)
);

-- 2.4 parents
create table if not exists public.parents (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete restrict,
  full_name text not null,
  email text not null unique,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.5 students
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete restrict,
  batch_id uuid not null references public.batches(id) on delete restrict,
  parent_id uuid not null references public.parents(id) on delete restrict,
  full_name text not null,
  email text not null,
  roll_number text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Partial unique index so multiple NULL roll_numbers are allowed per branch
create unique index if not exists students_branch_roll_number_unique_idx
  on public.students (branch_id, roll_number)
  where roll_number is not null;

-- 2.6 timetable (start_time / end_time interpreted in Asia/Karachi)
create table if not exists public.timetable (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete restrict,
  batch_id uuid not null references public.batches(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete restrict,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  room text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint timetable_end_after_start check (end_time > start_time)
);

-- 2.7 attendance
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete restrict,
  batch_id uuid not null references public.batches(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'absent', 'late')),
  notes text,
  marked_by uuid references public.profiles(id) on delete set null,
  alert_sent boolean not null default false,
  alert_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_student_batch_date_unique unique (student_id, batch_id, date)
);

-- 2.8 message_log
create table if not exists public.message_log (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.branches(id) on delete set null,
  message_type text not null check (message_type in ('absence_alert', 'class_reminder')),
  dedupe_key text not null unique,
  recipient_email text not null,
  subject text not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  error_message text,
  attendance_id uuid references public.attendance(id) on delete set null,
  timetable_id uuid references public.timetable(id) on delete set null,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Indexes (all foreign keys + common filter/composite query paths)
-- -----------------------------------------------------------------------------

create index if not exists profiles_branch_id_idx on public.profiles (branch_id);

create index if not exists batches_branch_id_idx on public.batches (branch_id);
create index if not exists batches_teacher_id_idx on public.batches (teacher_id);

create index if not exists parents_branch_id_idx on public.parents (branch_id);

create index if not exists students_branch_id_idx on public.students (branch_id);
create index if not exists students_batch_id_idx on public.students (batch_id);
create index if not exists students_parent_id_idx on public.students (parent_id);

create index if not exists timetable_branch_id_idx on public.timetable (branch_id);
create index if not exists timetable_batch_id_idx on public.timetable (batch_id);
create index if not exists timetable_teacher_id_idx on public.timetable (teacher_id);
create index if not exists timetable_active_schedule_idx
  on public.timetable (day_of_week, start_time)
  where is_active = true;

create index if not exists attendance_branch_id_idx on public.attendance (branch_id);
create index if not exists attendance_batch_id_idx on public.attendance (batch_id);
create index if not exists attendance_student_id_idx on public.attendance (student_id);
create index if not exists attendance_marked_by_idx on public.attendance (marked_by);
create index if not exists attendance_batch_date_idx on public.attendance (batch_id, date);
create index if not exists attendance_branch_date_status_idx on public.attendance (branch_id, date, status);

create index if not exists message_log_branch_id_idx on public.message_log (branch_id);
create index if not exists message_log_attendance_id_idx on public.message_log (attendance_id);
create index if not exists message_log_timetable_id_idx on public.message_log (timetable_id);
create index if not exists message_log_filter_idx
  on public.message_log (branch_id, message_type, status, created_at desc);

-- -----------------------------------------------------------------------------
-- 4. Private Helper Functions (SECURITY DEFINER, search_path = '')
-- -----------------------------------------------------------------------------

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
      and p.is_active = true
  );
$$;

create or replace function private.is_teacher_of_batch(p_batch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.batches b
    join public.profiles p on p.id = (select auth.uid())
    where b.id = p_batch_id
      and b.teacher_id = (select auth.uid())
      and b.is_active = true
      and p.role = 'teacher'
      and p.is_active = true
  );
$$;

create or replace function private.is_teacher_of_branch(p_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'teacher'
      and p.is_active = true
      and (
        p.branch_id = p_branch_id
        or exists (
          select 1
          from public.batches b
          where b.branch_id = p_branch_id
            and b.teacher_id = p.id
            and b.is_active = true
        )
      )
  );
$$;

create or replace function private.is_teacher_of_parent(p_parent_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    join public.batches b on b.id = s.batch_id
    join public.profiles p on p.id = (select auth.uid())
    where s.parent_id = p_parent_id
      and b.teacher_id = (select auth.uid())
      and b.is_active = true
      and p.role = 'teacher'
      and p.is_active = true
  );
$$;

-- Prevent teachers from escalating role, changing branch_id, is_active, email, or id
create or replace function private.prevent_profile_role_escalation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_setting('role', true) = 'authenticated' and not private.is_admin() then
    if new.id is distinct from old.id
      or new.role is distinct from old.role
      or new.branch_id is distinct from old.branch_id
      or new.is_active is distinct from old.is_active
      or new.email is distinct from old.email then
      raise exception 'Teachers cannot modify role, branch_id, is_active, email, or id.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- Prevent non-admin authenticated users (teachers) from forging alert_sent / alert_sent_at
create or replace function private.prevent_attendance_alert_override()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_setting('role', true) = 'authenticated' and not private.is_admin() then
    if tg_op = 'INSERT' then
      if new.alert_sent = true or new.alert_sent_at is not null then
        raise exception 'Only admins or service_role can set alert_sent or alert_sent_at.'
          using errcode = '42501';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.alert_sent is distinct from old.alert_sent
        or new.alert_sent_at is distinct from old.alert_sent_at then
        raise exception 'Only admins or service_role can modify alert_sent or alert_sent_at.'
          using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- Restrict helper function execution strictly
revoke execute on function private.is_admin() from public, anon;
revoke execute on function private.is_teacher_of_batch(uuid) from public, anon;
revoke execute on function private.is_teacher_of_branch(uuid) from public, anon;
revoke execute on function private.is_teacher_of_parent(uuid) from public, anon;

grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_teacher_of_batch(uuid) to authenticated;
grant execute on function private.is_teacher_of_branch(uuid) to authenticated;
grant execute on function private.is_teacher_of_parent(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Triggers
-- -----------------------------------------------------------------------------

drop trigger if exists trg_branches_set_updated_at on public.branches;
create trigger trg_branches_set_updated_at
  before update on public.branches
  for each row execute function private.set_updated_at();

drop trigger if exists trg_profiles_set_updated_at on public.profiles;
create trigger trg_profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists trg_profiles_prevent_escalation on public.profiles;
create trigger trg_profiles_prevent_escalation
  before update on public.profiles
  for each row execute function private.prevent_profile_role_escalation();

drop trigger if exists trg_batches_set_updated_at on public.batches;
create trigger trg_batches_set_updated_at
  before update on public.batches
  for each row execute function private.set_updated_at();

drop trigger if exists trg_parents_set_updated_at on public.parents;
create trigger trg_parents_set_updated_at
  before update on public.parents
  for each row execute function private.set_updated_at();

drop trigger if exists trg_students_set_updated_at on public.students;
create trigger trg_students_set_updated_at
  before update on public.students
  for each row execute function private.set_updated_at();

drop trigger if exists trg_timetable_set_updated_at on public.timetable;
create trigger trg_timetable_set_updated_at
  before update on public.timetable
  for each row execute function private.set_updated_at();

drop trigger if exists trg_attendance_set_updated_at on public.attendance;
create trigger trg_attendance_set_updated_at
  before update on public.attendance
  for each row execute function private.set_updated_at();

drop trigger if exists trg_attendance_prevent_alert_override on public.attendance;
create trigger trg_attendance_prevent_alert_override
  before insert or update on public.attendance
  for each row execute function private.prevent_attendance_alert_override();

drop trigger if exists trg_message_log_set_updated_at on public.message_log;
create trigger trg_message_log_set_updated_at
  before update on public.message_log
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Grants (explicit least-privilege; revoke from anon/public)
-- -----------------------------------------------------------------------------

revoke all on table
  public.branches,
  public.profiles,
  public.batches,
  public.parents,
  public.students,
  public.timetable,
  public.attendance,
  public.message_log
from public, anon;

grant select, insert, update, delete on table
  public.branches,
  public.profiles,
  public.batches,
  public.parents,
  public.students,
  public.timetable,
  public.attendance,
  public.message_log
to authenticated;

-- -----------------------------------------------------------------------------
-- 7. Row Level Security (enabled on ALL 8 public tables)
-- -----------------------------------------------------------------------------

alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.batches enable row level security;
alter table public.parents enable row level security;
alter table public.students enable row level security;
alter table public.timetable enable row level security;
alter table public.attendance enable row level security;
alter table public.message_log enable row level security;

-- ---- 7.1 branches ----
drop policy if exists branches_admin_all on public.branches;
create policy branches_admin_all on public.branches
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists branches_teacher_select on public.branches;
create policy branches_teacher_select on public.branches
  for select to authenticated
  using ((select private.is_teacher_of_branch(id)));

-- ---- 7.2 profiles ----
drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists profiles_self_select on public.profiles;
create policy profiles_self_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---- 7.3 batches ----
drop policy if exists batches_admin_all on public.batches;
create policy batches_admin_all on public.batches
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists batches_teacher_select on public.batches;
create policy batches_teacher_select on public.batches
  for select to authenticated
  using (teacher_id = (select auth.uid()));

-- ---- 7.4 parents ----
drop policy if exists parents_admin_all on public.parents;
create policy parents_admin_all on public.parents
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists parents_teacher_select on public.parents;
create policy parents_teacher_select on public.parents
  for select to authenticated
  using ((select private.is_teacher_of_parent(id)));

-- ---- 7.5 students ----
drop policy if exists students_admin_all on public.students;
create policy students_admin_all on public.students
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists students_teacher_select on public.students;
create policy students_teacher_select on public.students
  for select to authenticated
  using ((select private.is_teacher_of_batch(batch_id)));

-- ---- 7.6 timetable ----
drop policy if exists timetable_admin_all on public.timetable;
create policy timetable_admin_all on public.timetable
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists timetable_teacher_select on public.timetable;
create policy timetable_teacher_select on public.timetable
  for select to authenticated
  using (
    teacher_id = (select auth.uid())
    or (select private.is_teacher_of_batch(batch_id))
  );

-- ---- 7.7 attendance ----
drop policy if exists attendance_admin_all on public.attendance;
create policy attendance_admin_all on public.attendance
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists attendance_teacher_select on public.attendance;
create policy attendance_teacher_select on public.attendance
  for select to authenticated
  using ((select private.is_teacher_of_batch(batch_id)));

drop policy if exists attendance_teacher_insert on public.attendance;
create policy attendance_teacher_insert on public.attendance
  for insert to authenticated
  with check (
    (select private.is_teacher_of_batch(batch_id))
    and (marked_by is null or marked_by = (select auth.uid()))
  );

drop policy if exists attendance_teacher_update on public.attendance;
create policy attendance_teacher_update on public.attendance
  for update to authenticated
  using ((select private.is_teacher_of_batch(batch_id)))
  with check (
    (select private.is_teacher_of_batch(batch_id))
    and (marked_by is null or marked_by = (select auth.uid()))
  );

-- ---- 7.8 message_log (Admin-only) ----
drop policy if exists message_log_admin_all on public.message_log;
create policy message_log_admin_all on public.message_log
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- -----------------------------------------------------------------------------
-- 8. Reporting View (security_invoker = true)
-- -----------------------------------------------------------------------------

create or replace view public.attendance_summary_view
with (security_invoker = true)
as
select
  a.branch_id,
  br.name as branch_name,
  a.batch_id,
  ba.name as batch_name,
  a.date,
  count(*) filter (where a.status = 'present')::int as present_count,
  count(*) filter (where a.status = 'absent')::int as absent_count,
  count(*) filter (where a.status = 'late')::int as late_count,
  count(*)::int as total_count,
  count(*) filter (where a.alert_sent = true)::int as alerts_sent_count
from public.attendance a
join public.branches br on br.id = a.branch_id
join public.batches ba on ba.id = a.batch_id
group by a.branch_id, br.name, a.batch_id, ba.name, a.date;

revoke all on table public.attendance_summary_view from public, anon;
grant select on table public.attendance_summary_view to authenticated;
