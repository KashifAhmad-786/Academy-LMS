import { createClient } from "@/lib/supabase/server";
import { requireTeacher } from "@/lib/auth";
import { getDayName, normalizeTimeHHMM } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export default async function TeacherTimetablePage() {
  const profile = await requireTeacher();
  const supabase = await createClient();

  const { data: slots } = await supabase
    .from("timetable")
    .select("id, day_of_week, start_time, end_time, room, batches(name), branches(name)")
    .eq("teacher_id", profile.id)
    .eq("is_active", true)
    .order("day_of_week")
    .order("start_time");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          My Timetable
        </h1>
        <p className="text-sm text-stone-500">
          Weekly schedule in <span className="font-medium">Asia/Karachi</span>.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Day</th>
                <th className="px-4 py-3">Time (PKT)</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Room</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(slots ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    No timetable slots assigned to you yet.
                  </td>
                </tr>
              ) : (
                (slots ?? []).map((slot) => {
                  const ba = slot.batches as unknown as { name: string } | null;
                  const br = slot.branches as unknown as { name: string } | null;
                  return (
                    <tr key={slot.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {getDayName(slot.day_of_week)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-700">
                        {normalizeTimeHHMM(slot.start_time)} –{" "}
                        {normalizeTimeHHMM(slot.end_time)}
                      </td>
                      <td className="px-4 py-3 text-stone-700">
                        {ba?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {br?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {slot.room ?? "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
