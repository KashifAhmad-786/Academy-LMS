import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { BranchFilter } from "@/components/branch-filter";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminMessageLogPage({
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
    .from("message_log")
    .select("*, branches(name)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (branch) query = query.eq("branch_id", branch);
  const { data: logs } = await query;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Message Log
          </h1>
          <p className="text-sm text-stone-500">
            Deduplicated email delivery log for absence alerts and class reminders.
          </p>
        </div>
        <Suspense>
          <BranchFilter branches={branches ?? []} selectedBranchId={branch} />
        </Suspense>
      </div>

      <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Dedupe Key</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Sent At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(logs ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                    No messages logged yet.
                  </td>
                </tr>
              ) : (
                (logs ?? []).map((log) => {
                  const br = log.branches as unknown as { name: string } | null;
                  return (
                    <tr key={log.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 capitalize text-stone-700">
                        {log.message_type.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3 text-stone-700">
                        {log.recipient_email}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 font-medium text-stone-900">
                        {log.subject}
                        {log.error_message && (
                          <p className="truncate text-xs font-normal text-red-600">
                            {log.error_message}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {br?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-500">
                        {log.dedupe_key}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={log.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-500">
                        {log.sent_at
                          ? new Date(log.sent_at).toLocaleString("en-PK", {
                              timeZone: "Asia/Karachi",
                            })
                          : "—"}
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
