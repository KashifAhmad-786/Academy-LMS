import { GraduationCap } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-green-950 to-stone-900 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#fafbf7] p-8 shadow-2xl ring-1 ring-emerald-950/10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-md">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-stone-900">
              Academy LMS
            </h1>
            <p className="text-xs text-stone-500">
              Multi-branch attendance &amp; timetable portal
            </p>
          </div>
        </div>

        <LoginForm />

        <div className="mt-6 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
          <p className="font-medium text-stone-700">Invite-only access</p>
          <p className="mt-0.5">
            Public sign-up is disabled. Contact the academy administrator to
            receive a teacher account.
          </p>
        </div>
      </div>
    </main>
  );
}
