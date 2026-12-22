import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { BranchFilter } from "@/components/branch-filter";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  await requireAdmin();
  const { branch } = await searchParams;
  const supabase = await createClient();

  const { data: branches } = await supabase
    .from("branches")
    .select("id, name, code")
    .order("name");

  let query = supabase
    .from("attendance_summary_view")
    .select("*")
    .order("date", { ascending: false })
    .limit(50);

  if (branch) query = query.eq("branch_id", branch);
  const { data: summaries } = await query;

  const totals = (summaries ?? []).reduce(
    (acc, row) => ({
      present: acc.present + row.present_count,
      absent: acc.absent + row.absent_count,
      late: acc.late + row.late_count,
      alerts: acc.alerts + row.alerts_sent_count,
    }),
    { present: 0, absent: 0, late: 0, alerts: 0 },
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Attendance Reports
          </h1>
          <p className="text-sm text-stone-500">
            Aggregated via <code className="text-xs">attendance_summary_view</code>{" "}
            (security invoker).
          </p>
        </div>
        <Suspense>
          <BranchFilter branches={branches ?? []} selectedBranchId={branch} />
        </Suspense>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-stone-500">Present</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {totals.present}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-stone-500">Absent</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{totals.absent}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-stone-500">Late</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{totals.late}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-stone-500">
            Alerts Sent
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {totals.alerts}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Present</th>
                <th className="px-4 py-3">Absent</th>
                <th className="px-4 py-3">Late</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Alerts Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(summaries ?? []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-stone-500">
                    No attendance records found yet.
                  </td>
                </tr>
              ) : (
                (summaries ?? []).map((row) => (
                  <tr
                    key={`${row.branch_id}-${row.batch_id}-${row.date}`}
                    className="hover:bg-stone-50"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-stone-700">
                      {row.date}
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {row.branch_name}
                    </td>
                    <td className="px-4 py-3 font-medium text-stone-900">
                      {row.batch_name}
                    </td>
                    <td className="px-4 py-3 text-emerald-700">
                      {row.present_count}
                    </td>
                    <td className="px-4 py-3 text-red-700">
                      {row.absent_count}
                    </td>
                    <td className="px-4 py-3 text-amber-700">
                      {row.late_count}
                    </td>
                    <td className="px-4 py-3 text-stone-700">
                      {row.total_count}
                    </td>
                    <td className="px-4 py-3 text-emerald-800">
                      {row.alerts_sent_count}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
