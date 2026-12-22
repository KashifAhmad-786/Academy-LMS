import { requireAdmin } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard-shell";

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "dashboard" },
  { href: "/admin/branches", label: "Branches", icon: "branches" },
  { href: "/admin/batches", label: "Batches", icon: "batches" },
  { href: "/admin/teachers", label: "Teachers", icon: "teachers" },
  { href: "/admin/parents", label: "Parents", icon: "parents" },
  { href: "/admin/students", label: "Students", icon: "students" },
  { href: "/admin/timetable", label: "Timetable", icon: "timetable" },
  { href: "/admin/reports", label: "Reports", icon: "reports" },
  { href: "/admin/message-log", label: "Message Log", icon: "messages" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireAdmin();

  return (
    <DashboardShell
      role="admin"
      userName={profile.full_name}
      userEmail={profile.email}
      navItems={ADMIN_NAV}
    >
      {children}
    </DashboardShell>
  );
}
