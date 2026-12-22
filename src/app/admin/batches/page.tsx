import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { BatchForm, DeleteBatchButton } from "@/components/admin-forms";
import { BranchFilter } from "@/components/branch-filter";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminBatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  await requireAdmin();
  const { branch } = await searchParams;
  const supabase = await createClient();

  const [branchesRes, teachersRes] = await Promise.all([
    supabase.from("branches").select("id, name, code").order("name"),
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "teacher")
      .eq("is_active", true)
      .order("full_name"),
  ]);

  let batchQuery = supabase
    .from("batches")
    .select("id, name, subject, is_active, branches(name), profiles(full_name)")
    .order("name");

  if (branch) {
    batchQuery = batchQuery.eq("branch_id", branch);
  }

  const { data: batches } = await batchQuery;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Batches
          </h1>
          <p className="text-sm text-stone-500">
            Every batch belongs to a branch and can be assigned to a teacher.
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
          Add new batch
        </h2>
        <BatchForm
          branches={branchesRes.data ?? []}
          teachers={teachersRes.data ?? []}
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Teacher</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(batches ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    No batches found.
                  </td>
                </tr>
              ) : (
                (batches ?? []).map((b) => {
                  const br = b.branches as unknown as { name: string } | null;
                  const teacher = b.profiles as unknown as {
                    full_name: string;
                  } | null;
                  return (
                    <tr key={b.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {b.name}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {b.subject ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {br?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {teacher?.full_name ?? "Unassigned"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          value={b.is_active ? "active" : "inactive"}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DeleteBatchButton id={b.id} name={b.name} />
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
