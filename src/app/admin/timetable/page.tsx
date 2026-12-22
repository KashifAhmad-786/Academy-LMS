import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { getDayName, normalizeTimeHHMM } from "@/lib/timezone";
import {
  DeleteTimetableButton,
  TimetableForm,
} from "@/components/admin-forms";
import { BranchFilter } from "@/components/branch-filter";

export const dynamic = "force-dynamic";

export default async function AdminTimetablePage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  await requireAdmin();
  const { branch } = await searchParams;
  const supabase = await createClient();

  const [branchesRes, batchesRes, teachersRes] = await Promise.all([
    supabase.from("branches").select("id, name, code").order("name"),
    supabase.from("batches").select("id, name").order("name"),
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "teacher")
      .eq("is_active", true)
      .order("full_name"),
  ]);

  let ttQuery = supabase
    .from("timetable")
    .select(
      "id, day_of_week, start_time, end_time, room, branches(name), batches(name), profiles(full_name)",
    )
    .order("day_of_week")
    .order("start_time");

  if (branch) ttQuery = ttQuery.eq("branch_id", branch);
  const { data: slots } = await ttQuery;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Timetable
          </h1>
          <p className="text-sm text-stone-500">
            Class times are interpreted in <span className="font-medium">Asia/Karachi</span>{" "}
            for 10-minute email reminders.
          </p>
        </div>
        <Suspense>
          <BranchFilter
            branches={branchesRes.data ?? []}
            selectedBranchId={branch}
          />
        </Suspense>
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-stone-900">
          Add timetable slot
        </h2>
        <TimetableForm
          branches={branchesRes.data ?? []}
          batches={batchesRes.data ?? []}
          teachers={teachersRes.data ?? []}
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Day</th>
                <th className="px-4 py-3">Time (PKT)</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Teacher</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(slots ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                    No timetable entries found.
                  </td>
                </tr>
              ) : (
                (slots ?? []).map((slot) => {
                  const br = slot.branches as unknown as { name: string } | null;
                  const ba = slot.batches as unknown as { name: string } | null;
                  const te = slot.profiles as unknown as {
                    full_name: string;
                  } | null;
                  return (
                    <tr key={slot.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {getDayName(slot.day_of_week)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-700">
                        {normalizeTimeHHMM(slot.start_time)} –{" "}
                        {normalizeTimeHHMM(slot.end_time)}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {br?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {ba?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {te?.full_name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {slot.room ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DeleteTimetableButton id={slot.id} />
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
