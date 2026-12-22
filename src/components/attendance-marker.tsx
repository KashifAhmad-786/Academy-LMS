"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MailCheck, Save } from "lucide-react";
import { saveAttendanceAction } from "@/actions/attendance";
import type { AttendanceStatus } from "@/types/database";

export interface AttendanceStudentRow {
  student_id: string;
  full_name: string;
  roll_number: string | null;
  status: AttendanceStatus;
  notes: string;
  alert_sent: boolean;
}

interface AttendanceMarkerProps {
  batchId: string;
  date: string;
  initialRows: AttendanceStudentRow[];
}

export function AttendanceMarker({
  batchId,
  date,
  initialRows,
}: AttendanceMarkerProps) {
  const router = useRouter();
  const [rows, setRows] = useState<AttendanceStudentRow[]>(initialRows);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
    details?: string[];
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const updateRow = (
    studentId: string,
    patch: Partial<Pick<AttendanceStudentRow, "status" | "notes">>,
  ) => {
    setRows((prev) =>
      prev.map((row) =>
        row.student_id === studentId ? { ...row, ...patch } : row,
      ),
    );
  };

  const handleSave = () => {
    setFeedback(null);
    startTransition(async () => {
      const result = await saveAttendanceAction({
        batch_id: batchId,
        date,
        records: rows.map((r) => ({
          student_id: r.student_id,
          status: r.status,
          notes: r.notes,
        })),
      });

      if (result.error) {
        setFeedback({ type: "error", text: result.error });
        return;
      }

      const summaryParts = [result.success ?? "Attendance saved."];
      if ((result.alertsTriggered ?? 0) > 0) {
        summaryParts.push(
          `Triggered ${result.alertsTriggered} absence alert webhook(s).`,
        );
      }

      setFeedback({
        type: "success",
        text: summaryParts.join(" "),
        details: result.alertErrors,
      });
      router.refresh();
    });
  };

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
        No active students enrolled in this batch.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          <p className="font-medium">{feedback.text}</p>
          {feedback.details && feedback.details.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs text-amber-800">
              {feedback.details.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Roll #</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3">Parent Alert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((row) => (
                <tr key={row.student_id} className="hover:bg-stone-50">
                  <td className="px-4 py-3 font-mono text-xs text-stone-600">
                    {row.roll_number ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-medium text-stone-900">
                    {row.full_name}
                  </td>
                  <td className="px-4 py-3">
                    <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                      {(["present", "absent", "late"] as const).map((status) => {
                        const active = row.status === status;
                        const activeStyle =
                          status === "present"
                            ? "bg-emerald-600 text-white"
                            : status === "absent"
                              ? "bg-red-600 text-white"
                              : "bg-amber-500 text-white";
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => updateRow(row.student_id, { status })}
                            className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition ${
                              active
                                ? activeStyle
                                : "text-stone-600 hover:text-stone-900"
                            }`}
                          >
                            {status}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={row.notes}
                      onChange={(e) =>
                        updateRow(row.student_id, { notes: e.target.value })
                      }
                      placeholder="Optional note"
                      className="w-full min-w-[160px] rounded-md border border-stone-200 px-2.5 py-1 text-xs text-stone-800 focus:border-emerald-600 focus:outline-none"
                    />
                  </td>
                  <td className="px-4 py-3">
                    {row.alert_sent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                        <MailCheck className="h-3.5 w-3.5" />
                        Alert sent
                      </span>
                    ) : row.status === "absent" ? (
                      <span className="text-xs text-amber-700">
                        Will trigger on save
                      </span>
                    ) : (
                      <span className="text-xs text-stone-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {isPending ? "Saving attendance..." : "Save attendance"}
        </button>
      </div>
    </div>
  );
}
