import { createClient } from "@/lib/supabase/server";
import { requireTeacher } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function TeacherStudentsPage() {
  await requireTeacher();
  const supabase = await createClient();

  // RLS strictly restricts this query to students in the teacher's assigned batches
  const { data: students } = await supabase
    .from("students")
    .select("id, full_name, email, roll_number, batches(name), parents(full_name, email)")
    .eq("is_active", true)
    .order("full_name");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          My Students
        </h1>
        <p className="text-sm text-stone-500">
          Students enrolled in your assigned batches only.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Roll #</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Parent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(students ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-stone-500">
                    No students assigned to your batches yet.
                  </td>
                </tr>
              ) : (
                (students ?? []).map((s) => {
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
                        {ba?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-stone-800">{pa?.full_name ?? "—"}</p>
                        <p className="text-xs text-stone-500">
                          {pa?.email ?? ""}
                        </p>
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
