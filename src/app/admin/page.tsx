import Link from "next/link";
import { Suspense } from "react";
import {
  AlertTriangle,
  Building2,
  GraduationCap,
  MailCheck,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_TIMEZONE, getZonedParts } from "@/lib/timezone";
import { BranchFilter } from "@/components/branch-filter";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  await requireAdmin();
  const { branch } = await searchParams;
  const supabase = await createClient();
  const today = getZonedParts(new Date(), DEFAULT_TIMEZONE).date;

  const { data: branches } = await supabase
    .from("branches")
    .select("id, name, code, is_active")
    .order("name");

  let studentCountQuery = supabase
    .from("students")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true);
  let teacherCountQuery = supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "teacher")
    .eq("is_active", true);
  let absenteesQuery = supabase
    .from("attendance")
    .select(
      "id, date, alert_sent, students(full_name, roll_number), batches(name), branches(name)",
    )
    .eq("date", today)
    .eq("status", "absent")
    .order("created_at", { ascending: false })
    .limit(10);
  let messagesQuery = supabase
    .from("message_log")
    .select("id, message_type, recipient_email, subject, status, created_at")
    .order("created_at", { ascending: false })
    .limit(6);

  if (branch) {
    studentCountQuery = studentCountQuery.eq("branch_id", branch);
    teacherCountQuery = teacherCountQuery.eq("branch_id", branch);
    absenteesQuery = absenteesQuery.eq("branch_id", branch);
    messagesQuery = messagesQuery.eq("branch_id", branch);
  }

  const [studentsRes, teachersRes, absenteesRes, messagesRes] =
    await Promise.all([
      studentCountQuery,
      teacherCountQuery,
      absenteesQuery,
      messagesQuery,
    ]);

  const activeBranches = (branches ?? []).filter((b) => b.is_active).length;
  const absentees = absenteesRes.data ?? [];
  const messages = messagesRes.data ?? [];

  const cards = [
    {
      label: "Active Students",
      value: studentsRes.count ?? 0,
      icon: GraduationCap,
      color: "bg-emerald-50 text-emerald-700",
      href: "/admin/students",
    },
    {
      label: "Active Teachers",
      value: teachersRes.count ?? 0,
      icon: UserCheck,
      color: "bg-emerald-50 text-emerald-600",
      href: "/admin/teachers",
    },
    {
      label: "Active Branches",
      value: activeBranches,
      icon: Building2,
      color: "bg-green-50 text-green-700",
      href: "/admin/branches",
    },
    {
      label: "Today's Absentees",
      value: absentees.length,
      icon: AlertTriangle,
      color: "bg-red-50 text-red-600",
      href: "/admin/reports",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Admin Overview
          </h1>
          <p className="text-sm text-stone-500">
            Today ({today}, {DEFAULT_TIMEZONE}) across{" "}
            {branch ? "selected branch" : "all branches"}
          </p>
        </div>
        <Suspense>
          <BranchFilter branches={branches ?? []} selectedBranchId={branch} />
        </Suspense>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-stone-500">
                  {card.label}
                </p>
                <span className={`rounded-lg p-2 ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-stone-900">
                {card.value}
              </p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's Absentees */}
        <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
            <h2 className="text-base font-semibold text-stone-900">
              Today&apos;s Absentees
            </h2>
            <Link
              href="/admin/reports"
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              View reports
            </Link>
          </div>
          {absentees.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-stone-500">
              No absences recorded today.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {absentees.map((row) => {
                const student = row.students as unknown as {
                  full_name: string;
                  roll_number: string | null;
                } | null;
                const batch = row.batches as unknown as { name: string } | null;
                const branchRow = row.branches as unknown as {
                  name: string;
                } | null;
                return (
                  <div
                    key={row.id}
                    className="flex items-center justify-between px-5 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-stone-900">
                        {student?.full_name ?? "Student"}
                      </p>
                      <p className="text-xs text-stone-500">
                        {batch?.name} · {branchRow?.name}
                      </p>
                    </div>
                    <StatusBadge value={row.alert_sent ? "sent" : "pending"} />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Message Log */}
        <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
              <MailCheck className="h-4 w-4 text-emerald-700" />
              Recent Email Alerts
            </h2>
            <Link
              href="/admin/message-log"
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Full log
            </Link>
          </div>
          {messages.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-stone-500">
              No emails logged yet.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-stone-900">
                      {msg.subject}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {msg.recipient_email} ·{" "}
                      {msg.message_type.replace("_", " ")}
                    </p>
                  </div>
                  <StatusBadge value={msg.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
