import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { DeleteStudentButton, StudentForm } from "@/components/admin-forms";
import { BranchFilter } from "@/components/branch-filter";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  await requireAdmin();
  const { branch } = await searchParams;
  const supabase = await createClient();

  const [branchesRes, batchesRes, parentsRes] = await Promise.all([
    supabase.from("branches").select("id, name, code").order("name"),
    supabase.from("batches").select("id, name, branch_id").order("name"),
    supabase.from("parents").select("id, full_name, email").order("full_name"),
  ]);

  let studentQuery = supabase
    .from("students")
    .select(
      "id, full_name, email, roll_number, is_active, branches(name), batches(name), parents(full_name, email)",
    )
    .order("full_name");

  if (branch) studentQuery = studentQuery.eq("branch_id", branch);
  const { data: students } = await studentQuery;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Students
          </h1>
          <p className="text-sm text-stone-500">
            Enroll students into branches, batches, and link parent contacts.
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
          Enroll student
        </h2>
        <StudentForm
          branches={branchesRes.data ?? []}
          batches={batchesRes.data ?? []}
          parents={parentsRes.data ?? []}
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Roll #</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Parent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(students ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                    No students found.
                  </td>
                </tr>
              ) : (
                (students ?? []).map((s) => {
                  const br = s.branches as unknown as { name: string } | null;
                  const ba = s.batches as unknown as { name: string } | null;
                  const pa = s.parents as unknown as {
                    full_name: string;
                    email: string;
                  } | null;
                  return (
                    <tr key={s.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-mono text-xs text-stone-600">
                        {s.roll_number ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-stone-900">
                          {s.full_name}
                        </p>
                        <p className="text-xs text-stone-500">{s.email}</p>
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {br?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {ba?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-stone-800">{pa?.full_name ?? "—"}</p>
                        <p className="text-xs text-stone-500">
                          {pa?.email ?? ""}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          value={s.is_active ? "active" : "inactive"}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DeleteStudentButton id={s.id} name={s.full_name} />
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
