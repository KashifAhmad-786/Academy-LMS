import {
  BellRing,
  Building2,
  CalendarCheck2,
  Check,
  GraduationCap,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* Left Showcase Panel (Deep Forest Green) */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-950 via-green-950 to-emerald-900 p-8 text-[#fafbf7] sm:p-12 lg:p-14">
        {/* Subtle decorative glow */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-0 h-96 w-96 rounded-full bg-green-400/10 blur-3xl" />

        {/* Brand Header */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-800/60 text-emerald-100 shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-wider uppercase text-[#fafbf7]">
              Academy LMS
            </p>
            <p className="text-[11px] font-medium tracking-widest uppercase text-emerald-300/80">
              Multi-Branch Management
            </p>
          </div>
        </div>

        {/* Hero Copy + Feature Cards */}
        <div className="relative my-10 max-w-xl space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-900/60 px-3.5 py-1.5 text-xs font-medium text-emerald-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            A clearer way to run every campus
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#fafbf7] sm:text-4xl lg:text-5xl">
              Great academies start with{" "}
              <span className="text-emerald-300">better organization.</span>
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-emerald-100/80 sm:text-base">
              Bring your branches, batches, daily attendance, timetables, and
              automated parent alerts together in one dependable portal.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-400/15 bg-white/5 p-5 backdrop-blur-sm">
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-800/70 text-emerald-200">
                <Building2 className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-[#fafbf7]">
                Branches, connected
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                Keep teachers, batches, students, and parents organized per
                campus.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-400/15 bg-white/5 p-5 backdrop-blur-sm">
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-800/70 text-emerald-200">
                <CalendarCheck2 className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-[#fafbf7]">
                Attendance &amp; alerts, in sync
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                Mark attendance in seconds with one-time parent absence alerts
                and class reminders.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs text-emerald-100/80">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              Role-scoped access
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              Live PKT timetable
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BellRing className="h-3.5 w-3.5 text-emerald-300" />
              Automated n8n alerts
            </span>
          </div>
        </div>

        {/* Footer Tagline */}
        <p className="relative text-xs text-emerald-200/60">
          Everything your academy needs, in one place.
        </p>
      </section>

      {/* Right Login Panel (Warm Off-White) */}
      <section className="flex flex-col justify-between bg-[#fafbf7] p-8 sm:p-12 lg:p-14">
        {/* <div className="flex items-center justify-end text-xs text-stone-500">
          <span>Invite-only portal · Admin &amp; Teachers</span>
        </div> */}

        <div className="mx-auto w-full max-w-md py-8">
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
            <Lock className="h-5 w-5" />
          </div>

          <p className="text-xs font-semibold tracking-widest uppercase text-emerald-700">
            Your Academy Portal
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-stone-900">
            Welcome back
          </h2>
          <p className="mt-1.5 mb-7 text-sm text-stone-500">
            Sign in to manage batches, mark attendance, and view schedules.
          </p>

          <LoginForm />

          <div className="mt-6 rounded-xl border border-stone-200 bg-[#f3f5ee] px-4 py-3 text-xs text-stone-600">
            <span className="font-semibold text-stone-800">
              No public sign-up:
            </span>{" "}
            Teacher accounts are created exclusively by the academy
            administrator.
          </div>
        </div>

        <p className="text-center text-xs text-stone-400">
          By signing in, you agree to use your academy workspace responsibly.
        </p>
      </section>
    </main>
  );
}
