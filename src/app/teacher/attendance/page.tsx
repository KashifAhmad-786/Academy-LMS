import { createClient } from "@/lib/supabase/server";
import { requireTeacher } from "@/lib/auth";
import { DEFAULT_TIMEZONE, getZonedParts } from "@/lib/timezone";
import {
  AttendanceMarker,
  type AttendanceStudentRow,
} from "@/components/attendance-marker";

export const dynamic = "force-dynamic";

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string; date?: string }>;
}) {
  const profile = await requireTeacher();
  const params = await searchParams;
  const supabase = await createClient();

  const today = getZonedParts(new Date(), DEFAULT_TIMEZONE).date;
  const selectedDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : today;

  // Fetch only teacher's assigned batches (enforced by RLS + query filter)
  const { data: batches } = await supabase
    .from("batches")
    .select("id, name, subject")
    .eq("teacher_id", profile.id)
    .eq("is_active", true)
    .order("name");

  const activeBatchId =
    params.batch && (batches ?? []).some((b) => b.id === params.batch)
      ? params.batch
      : batches?.[0]?.id;

  let initialRows: AttendanceStudentRow[] = [];

  if (activeBatchId) {
    const [studentsRes, attendanceRes] = await Promise.all([
      supabase
        .from("students")
        .select("id, full_name, roll_number")
        .eq("batch_id", activeBatchId)
        .eq("is_active", true)
        .order("full_name"),
      supabase
        .from("attendance")
        .select("student_id, status, notes, alert_sent")
        .eq("batch_id", activeBatchId)
        .eq("date", selectedDate),
    ]);

    const attMap = new Map(
      (attendanceRes.data ?? []).map((row) => [row.student_id, row]),
    );

    initialRows = (studentsRes.data ?? []).map((stu) => {
      const existing = attMap.get(stu.id);
      return {
        student_id: stu.id,
        full_name: stu.full_name,
        roll_number: stu.roll_number,
        status: existing?.status ?? "present",
        notes: existing?.notes ?? "",
        alert_sent: existing?.alert_sent ?? false,
      };
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Mark Attendance
        </h1>
        <p className="text-sm text-stone-500">
          Marking a student as <strong>Absent</strong> triggers a one-time email
          alert to their parent. Editing and re-saving will never send a
          duplicate alert.
        </p>
      </div>

      {/* Selector Form */}
      <form
        method="GET"
        className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="batch"
            className="mb-1 block text-xs font-medium text-stone-700"
          >
            Assigned Batch
          </label>
          <select
            id="batch"
            name="batch"
            defaultValue={activeBatchId ?? ""}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          >
            {(batches ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
                {b.subject ? ` (${b.subject})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="date"
            className="mb-1 block text-xs font-medium text-stone-700"
          >
            Date
          </label>
          <input
            id="date"
            name="date"
            type="date"
            defaultValue={selectedDate}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <button
          type="submit"
          className="rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
        >
          Load sheet
        </button>
      </form>

      {!activeBatchId ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          No assigned batches found for your account.
        </div>
      ) : (
        <AttendanceMarker
          key={`${activeBatchId}-${selectedDate}`}
          batchId={activeBatchId}
          date={selectedDate}
          initialRows={initialRows}
        />
      )}
    </div>
  );
}
