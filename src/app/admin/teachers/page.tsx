import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { TeacherForm, ToggleTeacherButton } from "@/components/admin-forms";
import { BranchFilter } from "@/components/branch-filter";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminTeachersPage({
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

  let teachersQuery = supabase
    .from("profiles")
    .select("id, full_name, email, phone, is_active, branches(name)")
    .eq("role", "teacher")
    .order("full_name");

  if (branch) {
    teachersQuery = teachersQuery.eq("branch_id", branch);
  }

  const { data: teachers } = await teachersQuery;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Teachers
          </h1>
          <p className="text-sm text-stone-500">
            Create teacher accounts (public sign-up is disabled).
          </p>
        </div>
        <Suspense>
          <BranchFilter branches={branches ?? []} selectedBranchId={branch} />
        </Suspense>
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-stone-900">
          Create teacher account
        </h2>
        <TeacherForm branches={branches ?? []} />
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
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(teachers ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    No teachers found.
                  </td>
                </tr>
              ) : (
                (teachers ?? []).map((t) => {
                  const br = t.branches as unknown as { name: string } | null;
                  return (
                    <tr key={t.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {t.full_name}
                      </td>
                      <td className="px-4 py-3 text-stone-600">{t.email}</td>
                      <td className="px-4 py-3 text-stone-600">
                        {t.phone ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {br?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          value={t.is_active ? "active" : "inactive"}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ToggleTeacherButton id={t.id} isActive={t.is_active} />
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
