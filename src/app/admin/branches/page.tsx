import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { BranchForm, DeleteBranchButton } from "@/components/admin-forms";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminBranchesPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: branches } = await supabase
    .from("branches")
    .select("*")
    .order("name");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Branches
        </h1>
        <p className="text-sm text-stone-500">
          Manage all academy campuses and branch codes.
        </p>
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-stone-900">
          Add new branch
        </h2>
        <BranchForm />
      </section>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(branches ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    No branches yet. Add your first campus above.
                  </td>
                </tr>
              ) : (
                (branches ?? []).map((b) => (
                  <tr key={b.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-medium text-stone-900">
                      {b.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-stone-600">
                      {b.code}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{b.phone ?? "—"}</td>
                    <td className="px-4 py-3 text-stone-600">
                      {b.address ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={b.is_active ? "active" : "inactive"} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DeleteBranchButton id={b.id} name={b.name} />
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
