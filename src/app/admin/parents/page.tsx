import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { DeleteParentButton, ParentForm } from "@/components/admin-forms";
import { BranchFilter } from "@/components/branch-filter";

export const dynamic = "force-dynamic";

export default async function AdminParentsPage({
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
    .from("parents")
    .select("id, full_name, email, phone, branches(name)")
    .order("full_name");

  if (branch) query = query.eq("branch_id", branch);
  const { data: parents } = await query;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Parents
          </h1>
          <p className="text-sm text-stone-500">
            Guardians receive automated absence alerts via n8n email workflow.
          </p>
        </div>
        <Suspense>
          <BranchFilter branches={branches ?? []} selectedBranchId={branch} />
        </Suspense>
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-stone-900">
          Add new parent
        </h2>
        <ParentForm branches={branches ?? []} />
      </section>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(parents ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    No parents found.
                  </td>
                </tr>
              ) : (
                (parents ?? []).map((p) => {
                  const br = p.branches as unknown as { name: string } | null;
                  return (
                    <tr key={p.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {p.full_name}
                      </td>
                      <td className="px-4 py-3 text-stone-600">{p.email}</td>
                      <td className="px-4 py-3 text-stone-600">
                        {p.phone ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {br?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DeleteParentButton id={p.id} name={p.full_name} />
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
