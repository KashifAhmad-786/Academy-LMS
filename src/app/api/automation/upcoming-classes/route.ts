import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyWebhookSecret } from "@/lib/webhook-auth";
import {
  buildReminderDedupeKey,
  DEFAULT_TIMEZONE,
  getUpcomingClassTarget,
  normalizeTimeHHMM,
} from "@/lib/timezone";

export const dynamic = "force-dynamic";

/**
 * GET /api/automation/upcoming-classes
 * Protected by `x-webhook-secret` header (timing-safe comparison).
 *
 * Called every minute by n8n to find active classes starting in 10 minutes
 * in timezone `Asia/Karachi`, excluding those already marked `sent` in `message_log`.
 */
export async function GET(request: Request) {
  if (!verifyWebhookSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const target = getUpcomingClassTarget(new Date(), 10, DEFAULT_TIMEZONE);
  const adminClient = createAdminClient();

  const { data: slots, error } = await adminClient
    .from("timetable")
    .select(
      `
      id,
      branch_id,
      batch_id,
      teacher_id,
      day_of_week,
      start_time,
      end_time,
      room,
      branches(name),
      batches(name, subject),
      profiles(full_name, email)
    `,
    )
    .eq("is_active", true)
    .eq("day_of_week", target.dayOfWeek);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Filter classes whose HH:MM matches target (10 minutes from now in Asia/Karachi)
  const matchingSlots = (slots ?? []).filter(
    (slot) => normalizeTimeHHMM(slot.start_time) === target.time,
  );

  if (matchingSlots.length === 0) {
    return NextResponse.json({
      timezone: DEFAULT_TIMEZONE,
      target_date: target.date,
      target_day_of_week: target.dayOfWeek,
      target_start_time: target.time,
      classes: [],
    });
  }

  // Build deterministic dedupe keys and exclude already-sent reminders
  const candidateKeys = matchingSlots.map((slot) =>
    buildReminderDedupeKey(slot.id, target.date),
  );

  const { data: alreadySent } = await adminClient
    .from("message_log")
    .select("dedupe_key")
    .eq("status", "sent")
    .in("dedupe_key", candidateKeys);

  const sentSet = new Set((alreadySent ?? []).map((row) => row.dedupe_key));
  const pendingSlots = matchingSlots.filter(
    (slot) => !sentSet.has(buildReminderDedupeKey(slot.id, target.date)),
  );

  if (pendingSlots.length === 0) {
    return NextResponse.json({
      timezone: DEFAULT_TIMEZONE,
      target_date: target.date,
      target_day_of_week: target.dayOfWeek,
      target_start_time: target.time,
      classes: [],
    });
  }

  // Load enrolled active students for these batches
  const batchIds = [...new Set(pendingSlots.map((s) => s.batch_id))];
  const { data: students } = await adminClient
    .from("students")
    .select("batch_id, full_name, email")
    .eq("is_active", true)
    .in("batch_id", batchIds);

  const studentsByBatch = new Map<string, { full_name: string; email: string }[]>();
  for (const stu of students ?? []) {
    const list = studentsByBatch.get(stu.batch_id) ?? [];
    list.push({ full_name: stu.full_name, email: stu.email });
    studentsByBatch.set(stu.batch_id, list);
  }

  const classes = pendingSlots.map((slot) => {
    const branch = slot.branches as unknown as { name: string } | null;
    const batch = slot.batches as unknown as { name: string; subject: string | null } | null;
    const teacher = slot.profiles as unknown as { full_name: string; email: string } | null;
    const batchStudents = studentsByBatch.get(slot.batch_id) ?? [];

    return {
      timetable_id: slot.id,
      dedupe_key: buildReminderDedupeKey(slot.id, target.date),
      branch_id: slot.branch_id,
      branch_name: branch?.name ?? "Academy",
      batch_id: slot.batch_id,
      batch_name: batch?.name ?? "Batch",
      subject: batch?.subject ?? null,
      room: slot.room,
      date: target.date,
      start_time: normalizeTimeHHMM(slot.start_time),
      end_time: normalizeTimeHHMM(slot.end_time),
      teacher_name: teacher?.full_name ?? "Teacher",
      teacher_email: teacher?.email ?? null,
      student_emails: batchStudents.map((s) => s.email),
      students: batchStudents,
    };
  });

  return NextResponse.json({
    timezone: DEFAULT_TIMEZONE,
    target_date: target.date,
    target_day_of_week: target.dayOfWeek,
    target_start_time: target.time,
    classes,
  });
}
