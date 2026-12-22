export function StatusBadge({
  value,
}: {
  value: "present" | "absent" | "late" | "sent" | "pending" | "failed" | "active" | "inactive";
}) {
  const styles: Record<typeof value, string> = {
    present: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    sent: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    absent: "bg-red-50 text-red-700 ring-red-200",
    failed: "bg-red-50 text-red-700 ring-red-200",
    late: "bg-amber-50 text-amber-700 ring-amber-200",
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    inactive: "bg-stone-100 text-stone-600 ring-stone-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${styles[value]}`}
    >
      {value}
    </span>
  );
}
