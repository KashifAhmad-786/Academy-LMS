"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import {
  shouldTriggerAbsenceAlert,
  triggerAbsenceAlertWebhook,
} from "@/lib/n8n";
import { buildAbsenceDedupeKey } from "@/lib/timezone";
import { saveAttendanceSchema } from "@/lib/validators/schemas";

export interface SaveAttendanceResult {
  error?: string;
  success?: string;
  savedCount?: number;
  alertsTriggered?: number;
  alertErrors?: string[];
}

/**
 * Saves batch attendance for a given date.
 * - Defense in depth: validates profile, role, and batch ownership (in addition to RLS).
 * - Preserves existing `alert_sent` / `alert_sent_at` when updating.
 * - Triggers n8n absence alert webhook ONLY when `status === 'absent'` AND `alert_sent === false`.
 * - Never marks `alert_sent = true` here — n8n confirms delivery via `/api/automation/message-log`.
 */
export async function saveAttendanceAction(input: {
  batch_id: string;
  date: string;
  records: { student_id: string; status: "present" | "absent" | "late"; notes?: string }[];
}): Promise<SaveAttendanceResult> {
  const profile = await getCurrentProfile();
  if (!profile) {
    return { error: "You must be signed in to mark attendance." };
  }

  const parsed = saveAttendanceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid attendance data." };
  }

  const supabase = await createClient();

  // Fetch batch (RLS ensures teacher can only see assigned batches)
  const { data: batch, error: batchError } = await supabase
    .from("batches")
    .select("id, name, branch_id, teacher_id, branches(name)")
    .eq("id", parsed.data.batch_id)
    .maybeSingle();

  if (batchError || !batch) {
    return { error: "Batch not found or you do not have permission to access it." };
  }

  if (profile.role === "teacher" && batch.teacher_id !== profile.id) {
    return { error: "You can only mark attendance for your assigned batches." };
  }

  const studentIds = parsed.data.records.map((r) => r.student_id);

  // Verify students belong to this batch and fetch parent info for absence alerts
  const { data: students, error: studentsError } = await supabase
    .from("students")
    .select("id, full_name, batch_id, parent_id, parents(full_name, email)")
    .eq("batch_id", batch.id)
    .in("id", studentIds);

  if (studentsError || !students) {
    return { error: "Failed to load students for this batch." };
  }

  const studentMap = new Map(students.map((s) => [s.id, s]));

  // Load existing attendance records to preserve `alert_sent` state
  const { data: existingRows } = await supabase
    .from("attendance")
    .select("id, student_id, alert_sent")
    .eq("batch_id", batch.id)
    .eq("date", parsed.data.date)
    .in("student_id", studentIds);

  const existingMap = new Map(
    (existingRows ?? []).map((row) => [row.student_id, row]),
  );

  // Build upsert payload WITHOUT touching alert_sent / alert_sent_at
  const upsertRows = parsed.data.records
    .filter((rec) => studentMap.has(rec.student_id))
    .map((rec) => ({
      branch_id: batch.branch_id,
      batch_id: batch.id,
      student_id: rec.student_id,
      date: parsed.data.date,
      status: rec.status,
      notes: rec.notes || null,
      marked_by: profile.id,
    }));

  if (upsertRows.length === 0) {
    return { error: "No valid students found for this batch." };
  }

  const { data: savedRows, error: upsertError } = await supabase
    .from("attendance")
    .upsert(upsertRows, {
      onConflict: "student_id,batch_id,date",
    })
    .select("id, student_id, status, alert_sent");

  if (upsertError || !savedRows) {
    return { error: upsertError?.message ?? "Failed to save attendance." };
  }

  const branchName =
    (batch.branches as unknown as { name: string } | null)?.name ?? "Academy";

  let alertsTriggered = 0;
  const alertErrors: string[] = [];

  for (const row of savedRows) {
    const previouslySent =
      existingMap.get(row.student_id)?.alert_sent ?? row.alert_sent;

    if (
      !shouldTriggerAbsenceAlert({
        status: row.status,
        alreadyAlertSent: previouslySent,
      })
    ) {
      continue;
    }

    const student = studentMap.get(row.student_id);
    const parent = student?.parents as unknown as
      | { full_name: string; email: string }
      | null;

    if (!student || !parent?.email) {
      alertErrors.push(`Missing parent email for student ${row.student_id}`);
      continue;
    }

    const result = await triggerAbsenceAlertWebhook({
      attendance_id: row.id,
      dedupe_key: buildAbsenceDedupeKey(row.id),
      branch_id: batch.branch_id,
      branch_name: branchName,
      batch_id: batch.id,
      batch_name: batch.name,
      student_id: student.id,
      student_name: student.full_name,
      date: parsed.data.date,
      parent_name: parent.full_name,
      parent_email: parent.email,
    });

    if (result.triggered) {
      alertsTriggered += 1;
    } else if (result.error) {
      alertErrors.push(`${student.full_name}: ${result.error}`);
    }
  }

  revalidatePath("/teacher/attendance");
  revalidatePath("/teacher");
  revalidatePath("/admin");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/message-log");

  return {
    success: `Saved attendance for ${savedRows.length} student(s).`,
    savedCount: savedRows.length,
    alertsTriggered,
    alertErrors: alertErrors.length > 0 ? alertErrors : undefined,
  };
}
