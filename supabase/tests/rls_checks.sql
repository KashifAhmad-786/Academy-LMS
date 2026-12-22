-- =============================================================================
-- Academy LMS — Schema Constraints & RLS Verification (supabase/tests/rls_checks.sql)
-- =============================================================================
-- Runs inside a transaction and always ROLLS BACK so no test data persists.
-- Prerequisites: 0001_initial_schema.sql applied (seed.sql optional).
-- =============================================================================

begin;

do $$
declare
  v_branch_a uuid := gen_random_uuid();
  v_branch_b uuid := gen_random_uuid();
  v_admin_id uuid := gen_random_uuid();
  v_admin_2  uuid := gen_random_uuid();
  v_t1_id    uuid := gen_random_uuid();
  v_t2_id    uuid := gen_random_uuid();
  v_batch_1  uuid := gen_random_uuid();
  v_batch_2  uuid := gen_random_uuid();
  v_parent_1 uuid := gen_random_uuid();
  v_parent_2 uuid := gen_random_uuid();
  v_stu_1    uuid := gen_random_uuid();
  v_stu_2    uuid := gen_random_uuid();
  v_att_1    uuid := gen_random_uuid();
  v_count    int;
  v_failed   boolean;
begin
  delete from public.profiles where role = 'admin';

  insert into auth.users (id, email, aud, role, created_at, updated_at)
  values
    (v_admin_id, 'test-admin@example.com',   'authenticated', 'authenticated', now(), now()),
    (v_admin_2,  'test-admin-2@example.com', 'authenticated', 'authenticated', now(), now()),
    (v_t1_id,    'test-t1@example.com',      'authenticated', 'authenticated', now(), now()),
    (v_t2_id,    'test-t2@example.com',      'authenticated', 'authenticated', now(), now());

  insert into public.branches (id, name, code)
  values
    (v_branch_a, 'Test Branch A', 'TBA-' || substr(v_branch_a::text, 1, 6)),
    (v_branch_b, 'Test Branch B', 'TBB-' || substr(v_branch_b::text, 1, 6));

  insert into public.profiles (id, role, full_name, email, branch_id)
  values
    (v_admin_id, 'admin',   'Test Admin',     'test-admin@example.com', null),
    (v_t1_id,    'teacher', 'Test Teacher 1', 'test-t1@example.com',    v_branch_a),
    (v_t2_id,    'teacher', 'Test Teacher 2', 'test-t2@example.com',    v_branch_b);

  -- TEST 1: Single admin partial unique index
  v_failed := false;
  begin
    insert into public.profiles (id, role, full_name, email)
    values (v_admin_2, 'admin', 'Illegal Admin 2', 'test-admin-2@example.com');
  exception when unique_violation then
    v_failed := true;
  end;
  assert v_failed, 'FAIL: profiles_only_one_admin_idx did not block second admin';

  -- TEST 2: batches.branch_id NOT NULL
  v_failed := false;
  begin
    insert into public.batches (branch_id, teacher_id, name)
    values (null, v_t1_id, 'Orphan Batch');
  exception when not_null_violation then
    v_failed := true;
  end;
  assert v_failed, 'FAIL: batches.branch_id NOT NULL did not block null branch_id';

  insert into public.batches (id, branch_id, teacher_id, name)
  values
    (v_batch_1, v_branch_a, v_t1_id, 'Batch 1'),
    (v_batch_2, v_branch_b, v_t2_id, 'Batch 2');

  insert into public.parents (id, branch_id, full_name, email)
  values
    (v_parent_1, v_branch_a, 'Parent 1', 'test-p1@example.com'),
    (v_parent_2, v_branch_b, 'Parent 2', 'test-p2@example.com');

  insert into public.students (id, branch_id, batch_id, parent_id, full_name, email, roll_number)
  values
    (v_stu_1, v_branch_a, v_batch_1, v_parent_1, 'Student 1', 'test-s1@example.com', 'R-001'),
    (v_stu_2, v_branch_b, v_batch_2, v_parent_2, 'Student 2', 'test-s2@example.com', 'R-002');

  insert into public.attendance (id, branch_id, batch_id, student_id, date, status, marked_by)
  values (v_att_1, v_branch_a, v_batch_1, v_stu_1, current_date, 'absent', v_t1_id);

  -- TEST 3: Unique attendance per (student_id, batch_id, date)
  v_failed := false;
  begin
    insert into public.attendance (branch_id, batch_id, student_id, date, status)
    values (v_branch_a, v_batch_1, v_stu_1, current_date, 'present');
  exception when unique_violation then
    v_failed := true;
  end;
  assert v_failed, 'FAIL: attendance UNIQUE (student_id, batch_id, date) did not block duplicate';

  -- TEST 4: Unique message_log.dedupe_key
  insert into public.message_log (branch_id, message_type, dedupe_key, recipient_email, subject, status)
  values (v_branch_a, 'absence_alert', 'test-dedupe-key', 'test-p1@example.com', 'Subj', 'sent');

  v_failed := false;
  begin
    insert into public.message_log (branch_id, message_type, dedupe_key, recipient_email, subject, status)
    values (v_branch_a, 'absence_alert', 'test-dedupe-key', 'test-p1@example.com', 'Subj', 'sent');
  exception when unique_violation then
    v_failed := true;
  end;
  assert v_failed, 'FAIL: message_log UNIQUE (dedupe_key) did not block duplicate';

  -- TEST 5: RLS isolation for Teacher 1
  perform set_config('request.jwt.claims', json_build_object('sub', v_t1_id::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into v_count from public.batches where id = v_batch_2;
  assert v_count = 0, 'FAIL: Teacher 1 can see Teacher 2 batch';

  select count(*) into v_count from public.students where id = v_stu_2;
  assert v_count = 0, 'FAIL: Teacher 1 can see Teacher 2 student';

  select count(*) into v_count from public.parents where id = v_parent_2;
  assert v_count = 0, 'FAIL: Teacher 1 can see Teacher 2 parent';

  select count(*) into v_count from public.message_log;
  assert v_count = 0, 'FAIL: Teacher 1 can read message_log';

  -- Teacher 1 cannot forge alert_sent = true
  v_failed := false;
  begin
    update public.attendance set alert_sent = true where id = v_att_1;
  exception when insufficient_privilege then
    v_failed := true;
  end;
  assert v_failed, 'FAIL: Teacher 1 forged alert_sent = true';

  -- Teacher 1 cannot escalate own role to admin
  v_failed := false;
  begin
    update public.profiles set role = 'admin' where id = v_t1_id;
  exception when insufficient_privilege then
    v_failed := true;
  end;
  assert v_failed, 'FAIL: Teacher 1 escalated role to admin';

  reset role;
  raise notice 'ALL SCHEMA & RLS CHECKS PASSED.';
end;
$$;

rollback;
