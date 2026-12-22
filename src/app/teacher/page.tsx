import Link from "next/link";
import { CalendarClock, CheckSquare, Layers } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireTeacher } from "@/lib/auth";
import {
  DEFAULT_TIMEZONE,
  getDayName,
  getZonedParts,
  normalizeTimeHHMM,
} from "@/lib/timezone";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const profile = await requireTeacher();
  const supabase = await createClient();
  const now = getZonedParts(new Date(), DEFAULT_TIMEZONE);

  const [batchesRes, todayClassesRes] = await Promise.all([
    supabase
      .from("batches")
      .select("id, name, subject, branches(name)")
      .eq("teacher_id", profile.id)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("timetable")
      .select("id, start_time, end_time, room, batch_id, batches(name), branches(name)")
      .eq("teacher_id", profile.id)
      .eq("day_of_week", now.dayOfWeek)
      .eq("is_active", true)
      .order("start_time"),
  ]);

  const batches = batchesRes.data ?? [];
  const todayClasses = todayClassesRes.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Welcome, {profile.full_name}
        </h1>
        <p className="text-sm text-stone-500">
          {getDayName(now.dayOfWeek)}, {now.date} ({DEFAULT_TIMEZONE})
        </p>
      </div>

      {/* Today's Classes */}
      <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
            <CalendarClock className="h-4 w-4 text-emerald-700" />
            Today&apos;s Classes
          </h2>
          <Link
            href="/teacher/timetable"
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            Full timetable
          </Link>
        </div>

        {todayClasses.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-stone-500">
            No classes scheduled for today.
          </p>
        ) : (
          <div className="divide-y divide-stone-100">
            {todayClasses.map((slot) => {
              const ba = slot.batches as unknown as { name: string } | null;
              const br = slot.branches as unknown as { name: string } | null;
              return (
                <div
                  key={slot.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-stone-900">
                      {ba?.name ?? "Batch"}
                    </p>
                    <p className="text-xs text-stone-500">
                      {normalizeTimeHHMM(slot.start_time)} –{" "}
                      {normalizeTimeHHMM(slot.end_time)} ·{" "}
                      {slot.room ?? "No room"} · {br?.name}
                    </p>
                  </div>
                  <Link
                    href={`/teacher/attendance?batch=${slot.batch_id}&date=${now.date}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    Mark attendance
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Assigned Batches */}
      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-stone-900">
          <Layers className="h-4 w-4 text-emerald-700" />
          My Assigned Batches
        </h2>
        {batches.length === 0 ? (
          <p className="text-sm text-stone-500">
            You do not have any batches assigned yet. Contact the admin.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {batches.map((b) => {
              const br = b.branches as unknown as { name: string } | null;
              return (
                <div
                  key={b.id}
                  className="rounded-lg border border-stone-200 p-4 transition hover:border-emerald-200"
                >
                  <p className="font-semibold text-stone-900">{b.name}</p>
                  <p className="text-xs text-stone-500">
                    {b.subject ?? "General"} · {br?.name}
                  </p>
                  <Link
                    href={`/teacher/attendance?batch=${b.id}&date=${now.date}`}
                    className="mt-3 inline-block text-xs font-medium text-emerald-700 hover:text-emerald-800"
                  >
                    Open attendance sheet →
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
