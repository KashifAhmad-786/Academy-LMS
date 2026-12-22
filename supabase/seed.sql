-- =============================================================================
-- Academy LMS — Dummy Seed Data (supabase/seed.sql)
-- =============================================================================
-- WARNING: Dummy data and @example.com emails ONLY. Never use in production.
-- Fully idempotent (safe to re-run).
--
-- Local dev login credentials (if auth.users seeding succeeds):
--   Admin:   admin@example.com        / ChangeMe123!
--   Teacher: teacher.ali@example.com  / ChangeMe123!
--   Teacher: teacher.sara@example.com / ChangeMe123!
--
-- On hosted Supabase projects where direct inserts into auth.users are
-- restricted, create those 3 users via the Supabase Auth Admin API / Dashboard,
-- then re-run this script.
-- =============================================================================

insert into public.branches (id, name, code, address, phone, is_active)
values
  ('11111111-1111-4111-8111-111111111101', 'Main Campus',  'MAIN',  '101 Main Boulevard, Lahore', '+92-42-0000001', true),
  ('11111111-1111-4111-8111-111111111102', 'North Campus', 'NORTH', '202 North Avenue, Lahore',   '+92-42-0000002', true)
on conflict (code) do nothing;

do $$
declare
  v_admin_id uuid := '22222222-2222-4222-8222-222222222201';
  v_ali_id   uuid := '22222222-2222-4222-8222-222222222202';
  v_sara_id  uuid := '22222222-2222-4222-8222-222222222203';

  v_branch_main  uuid := '11111111-1111-4111-8111-111111111101';
  v_branch_north uuid := '11111111-1111-4111-8111-111111111102';

  v_batch_math uuid := '33333333-3333-4333-8333-333333333301';
  v_batch_phys uuid := '33333333-3333-4333-8333-333333333302';
  v_batch_cs   uuid := '33333333-3333-4333-8333-333333333303';

  v_parent_1 uuid := '44444444-4444-4444-8444-444444444401';
  v_parent_2 uuid := '44444444-4444-4444-8444-444444444402';
  v_parent_3 uuid := '44444444-4444-4444-8444-444444444403';
  v_parent_4 uuid := '44444444-4444-4444-8444-444444444404';

  v_student_1 uuid := '55555555-5555-4555-8555-555555555501';
  v_student_2 uuid := '55555555-5555-4555-8555-555555555502';
  v_student_3 uuid := '55555555-5555-4555-8555-555555555503';
  v_student_4 uuid := '55555555-5555-4555-8555-555555555504';
  v_student_5 uuid := '55555555-5555-4555-8555-555555555505';
  v_student_6 uuid := '55555555-5555-4555-8555-555555555506';

  v_tt_1 uuid := '66666666-6666-4666-8666-666666666601';
  v_tt_2 uuid := '66666666-6666-4666-8666-666666666602';
  v_tt_3 uuid := '66666666-6666-4666-8666-666666666603';
  v_tt_4 uuid := '66666666-6666-4666-8666-666666666604';

  v_att_1 uuid := '77777777-7777-4777-8777-777777777701';
  v_att_2 uuid := '77777777-7777-4777-8777-777777777702';
  v_att_3 uuid := '77777777-7777-4777-8777-777777777703';

  v_users_ready boolean := false;
begin
  begin
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, confirmation_token, recovery_token,
      email_change_token_new, email_change,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at
    )
    values
      (
        v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'admin@example.com', crypt('ChangeMe123!', gen_salt('bf')),
        now(), '', '', '', '',
        '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Academy Admin"}'::jsonb,
        now(), now()
      ),
      (
        v_ali_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'teacher.ali@example.com', crypt('ChangeMe123!', gen_salt('bf')),
        now(), '', '', '', '',
        '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Ali Raza"}'::jsonb,
        now(), now()
      ),
      (
        v_sara_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'teacher.sara@example.com', crypt('ChangeMe123!', gen_salt('bf')),
        now(), '', '', '', '',
        '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Sara Khan"}'::jsonb,
        now(), now()
      )
    on conflict (id) do nothing;

    select id into v_admin_id from auth.users where email = 'admin@example.com';
    select id into v_ali_id   from auth.users where email = 'teacher.ali@example.com';
    select id into v_sara_id  from auth.users where email = 'teacher.sara@example.com';

    if v_admin_id is not null and v_ali_id is not null and v_sara_id is not null then
      v_users_ready := true;
    end if;
  exception when insufficient_privilege or undefined_table or undefined_function then
    raise notice 'Skipping direct auth.users insert (use Supabase Auth Admin API on hosted projects).';
  end;

  if not v_users_ready then
    raise notice 'Seed completed for branches only. Create admin@example.com, teacher.ali@example.com, and teacher.sara@example.com in Auth, then re-run seed.sql.';
    return;
  end if;

  insert into public.profiles (id, role, full_name, email, phone, branch_id, is_active)
  values
    (v_admin_id, 'admin',   'Academy Admin', 'admin@example.com',        '+92-300-0000001', null,           true),
    (v_ali_id,   'teacher', 'Ali Raza',      'teacher.ali@example.com',  '+92-300-0000002', v_branch_main,  true),
    (v_sara_id,  'teacher', 'Sara Khan',     'teacher.sara@example.com', '+92-300-0000003', v_branch_north, true)
  on conflict (id) do nothing;

  insert into public.batches (id, branch_id, teacher_id, name, subject, is_active)
  values
    (v_batch_math, v_branch_main,  v_ali_id,  'Grade 10 Math A',     'Mathematics',      true),
    (v_batch_phys, v_branch_main,  v_ali_id,  'Grade 10 Physics A',  'Physics',          true),
    (v_batch_cs,   v_branch_north, v_sara_id, 'Grade 11 CS Morning', 'Computer Science', true)
  on conflict (branch_id, name) do nothing;

  insert into public.parents (id, branch_id, full_name, email, phone)
  values
    (v_parent_1, v_branch_main,  'Tariq Mahmood', 'parent.tariq@example.com',  '+92-301-0000001'),
    (v_parent_2, v_branch_main,  'Nadia Ahmed',   'parent.nadia@example.com',  '+92-301-0000002'),
    (v_parent_3, v_branch_north, 'Kamran Siddiq', 'parent.kamran@example.com', '+92-301-0000003'),
    (v_parent_4, v_branch_north, 'Ayesha Malik',  'parent.ayesha@example.com', '+92-301-0000004')
  on conflict (email) do nothing;

  insert into public.students (id, branch_id, batch_id, parent_id, full_name, email, roll_number, is_active)
  values
    (v_student_1, v_branch_main,  v_batch_math, v_parent_1, 'Zain Tariq',    'student.zain@example.com',   'MAIN-101',  true),
    (v_student_2, v_branch_main,  v_batch_math, v_parent_2, 'Hina Ahmed',    'student.hina@example.com',   'MAIN-102',  true),
    (v_student_3, v_branch_main,  v_batch_phys, v_parent_1, 'Bilal Tariq',   'student.bilal@example.com',  'MAIN-103',  true),
    (v_student_4, v_branch_main,  v_batch_phys, v_parent_2, 'Fatima Ahmed',  'student.fatima@example.com', 'MAIN-104',  true),
    (v_student_5, v_branch_north, v_batch_cs,   v_parent_3, 'Usman Kamran',  'student.usman@example.com',  'NORTH-201', true),
    (v_student_6, v_branch_north, v_batch_cs,   v_parent_4, 'Marium Ayesha', 'student.marium@example.com', 'NORTH-202', true)
  on conflict (id) do nothing;

  insert into public.timetable (id, branch_id, batch_id, teacher_id, day_of_week, start_time, end_time, room, is_active)
  values
    (v_tt_1, v_branch_main,  v_batch_math, v_ali_id,  1, '16:00', '17:00', 'Room 101', true),
    (v_tt_2, v_branch_main,  v_batch_phys, v_ali_id,  3, '17:30', '18:30', 'Lab 1',    true),
    (v_tt_3, v_branch_north, v_batch_cs,   v_sara_id, 2, '10:00', '11:30', 'CS Lab A', true),
    (v_tt_4, v_branch_north, v_batch_cs,   v_sara_id, 4, '10:00', '11:30', 'CS Lab A', true)
  on conflict (id) do nothing;

  insert into public.attendance (
    id, branch_id, batch_id, student_id, date, status, notes, marked_by, alert_sent, alert_sent_at
  )
  values
    (v_att_1, v_branch_main,  v_batch_math, v_student_1, current_date - 1, 'absent',  'Unexcused absence', v_ali_id,  true,  now() - interval '20 hours'),
    (v_att_2, v_branch_main,  v_batch_math, v_student_2, current_date - 1, 'present', null,                v_ali_id,  false, null),
    (v_att_3, v_branch_north, v_batch_cs,   v_student_5, current_date - 1, 'late',    'Arrived 10m late',  v_sara_id, false, null)
  on conflict (student_id, batch_id, date) do nothing;

  insert into public.message_log (
    branch_id, message_type, dedupe_key, recipient_email, subject, status,
    attendance_id, timetable_id, sent_at
  )
  values
    (
      v_branch_main,
      'absence_alert',
      'absence:' || v_att_1::text,
      'parent.tariq@example.com',
      'Absence Alert: Zain Tariq — Grade 10 Math A',
      'sent',
      v_att_1,
      null,
      now() - interval '20 hours'
    ),
    (
      v_branch_north,
      'class_reminder',
      'reminder:' || v_tt_3::text || ':' || to_char(current_date - 1, 'YYYY-MM-DD'),
      'teacher.sara@example.com',
      'Class Reminder: Grade 11 CS Morning starts in 10 minutes',
      'sent',
      null,
      v_tt_3,
      now() - interval '22 hours'
    )
  on conflict (dedupe_key) do nothing;
end;
$$;
