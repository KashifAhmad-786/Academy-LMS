import { requireTeacher } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard-shell";

const TEACHER_NAV: NavItem[] = [
  { href: "/teacher", label: "Today's Classes", icon: "dashboard" },
  { href: "/teacher/attendance", label: "Mark Attendance", icon: "attendance" },
  { href: "/teacher/students", label: "My Students", icon: "students" },
  { href: "/teacher/timetable", label: "My Timetable", icon: "timetable" },
];

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireTeacher();

  return (
    <DashboardShell
      role="teacher"
      userName={profile.full_name}
      userEmail={profile.email}
      navItems={TEACHER_NAV}
    >
      {children}
    </DashboardShell>
  );
}
