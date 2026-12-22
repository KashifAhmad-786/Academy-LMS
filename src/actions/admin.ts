"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import {
  batchSchema,
  branchSchema,
  parentSchema,
  studentSchema,
  timetableSchema,
} from "@/lib/validators/schemas";
import type { ActionState } from "@/actions/auth";

/* -------------------------------------------------------------------------- */
/*                                  BRANCHES                                  */
/* -------------------------------------------------------------------------- */

export async function createBranchAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = branchSchema.safeParse({
    name: formData.get("name"),
    code: formData.get("code"),
    address: formData.get("address"),
    phone: formData.get("phone"),
    is_active: true,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid branch data." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("branches").insert({
    name: parsed.data.name,
    code: parsed.data.code,
    address: parsed.data.address || null,
    phone: parsed.data.phone || null,
    is_active: true,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/branches");
  revalidatePath("/admin");
  return { success: `Branch "${parsed.data.name}" created.` };
}

export async function deleteBranchAction(id: string): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("branches").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/branches");
  revalidatePath("/admin");
  return { success: "Branch deleted." };
}

/* -------------------------------------------------------------------------- */
/*                                   BATCHES                                  */
/* -------------------------------------------------------------------------- */

export async function createBatchAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = batchSchema.safeParse({
    branch_id: formData.get("branch_id"),
    teacher_id: formData.get("teacher_id"),
    name: formData.get("name"),
    subject: formData.get("subject"),
    is_active: true,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid batch data." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("batches").insert({
    branch_id: parsed.data.branch_id,
    teacher_id: parsed.data.teacher_id || null,
    name: parsed.data.name,
    subject: parsed.data.subject || null,
    is_active: true,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/batches");
  revalidatePath("/admin");
  return { success: `Batch "${parsed.data.name}" created.` };
}

export async function assignBatchTeacherAction(
  batchId: string,
  teacherId: string | null,
): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("batches")
    .update({ teacher_id: teacherId || null })
    .eq("id", batchId);

  if (error) return { error: error.message };
  revalidatePath("/admin/batches");
  return { success: "Batch teacher updated." };
}

export async function deleteBatchAction(id: string): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("batches").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/batches");
  revalidatePath("/admin");
  return { success: "Batch deleted." };
}

/* -------------------------------------------------------------------------- */
/*                                  TEACHERS                                  */
/* -------------------------------------------------------------------------- */

export async function toggleTeacherActiveAction(
  teacherId: string,
  isActive: boolean,
): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", teacherId)
    .eq("role", "teacher");

  if (error) return { error: error.message };
  revalidatePath("/admin/teachers");
  revalidatePath("/admin");
  return { success: isActive ? "Teacher activated." : "Teacher deactivated." };
}

/* -------------------------------------------------------------------------- */
/*                                   PARENTS                                  */
/* -------------------------------------------------------------------------- */

export async function createParentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = parentSchema.safeParse({
    branch_id: formData.get("branch_id"),
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid parent data." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("parents").insert({
    branch_id: parsed.data.branch_id,
    full_name: parsed.data.full_name,
    email: parsed.data.email.toLowerCase(),
    phone: parsed.data.phone || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/parents");
  return { success: `Parent "${parsed.data.full_name}" added.` };
}

export async function deleteParentAction(id: string): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("parents").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/parents");
  return { success: "Parent deleted." };
}

/* -------------------------------------------------------------------------- */
/*                                  STUDENTS                                  */
/* -------------------------------------------------------------------------- */

export async function createStudentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = studentSchema.safeParse({
    branch_id: formData.get("branch_id"),
    batch_id: formData.get("batch_id"),
    parent_id: formData.get("parent_id"),
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    roll_number: formData.get("roll_number"),
    is_active: true,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid student data." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("students").insert({
    branch_id: parsed.data.branch_id,
    batch_id: parsed.data.batch_id,
    parent_id: parsed.data.parent_id,
    full_name: parsed.data.full_name,
    email: parsed.data.email.toLowerCase(),
    roll_number: parsed.data.roll_number || null,
    is_active: true,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/students");
  revalidatePath("/admin");
  return { success: `Student "${parsed.data.full_name}" enrolled.` };
}

export async function deleteStudentAction(id: string): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("students").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath("/admin");
  return { success: "Student deleted." };
}

/* -------------------------------------------------------------------------- */
/*                                 TIMETABLE                                  */
/* -------------------------------------------------------------------------- */

export async function createTimetableAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = timetableSchema.safeParse({
    branch_id: formData.get("branch_id"),
    batch_id: formData.get("batch_id"),
    teacher_id: formData.get("teacher_id"),
    day_of_week: formData.get("day_of_week"),
    start_time: formData.get("start_time"),
    end_time: formData.get("end_time"),
    room: formData.get("room"),
    is_active: true,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid timetable entry.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("timetable").insert({
    branch_id: parsed.data.branch_id,
    batch_id: parsed.data.batch_id,
    teacher_id: parsed.data.teacher_id,
    day_of_week: parsed.data.day_of_week,
    start_time: parsed.data.start_time.slice(0, 5),
    end_time: parsed.data.end_time.slice(0, 5),
    room: parsed.data.room || null,
    is_active: true,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/timetable");
  revalidatePath("/teacher/timetable");
  revalidatePath("/teacher");
  return { success: "Timetable slot created." };
}

export async function deleteTimetableAction(id: string): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("timetable").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/timetable");
  revalidatePath("/teacher/timetable");
  return { success: "Timetable slot deleted." };
}
