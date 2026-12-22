"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import type { ActionState } from "@/actions/auth";
import {
  createBatchAction,
  createBranchAction,
  createParentAction,
  createStudentAction,
  createTimetableAction,
  deleteBatchAction,
  deleteBranchAction,
  deleteParentAction,
  deleteStudentAction,
  deleteTimetableAction,
  toggleTeacherActiveAction,
} from "@/actions/admin";
import { createTeacherAction } from "@/actions/auth";
import { DeleteButton } from "@/components/delete-button";
import { getDayName } from "@/lib/timezone";

const INITIAL: ActionState = {};

const inputCls =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20";
const labelCls = "mb-1 block text-xs font-medium text-stone-700";
const btnCls =
  "inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60";

function Feedback({ state }: { state: ActionState }) {
  if (state.error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        {state.error}
      </div>
    );
  }
  if (state.success) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        {state.success}
      </div>
    );
  }
  return null;
}

export function BranchForm() {
  const [state, action, pending] = useActionState(createBranchAction, INITIAL);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelCls}>Branch name *</label>
          <input name="name" required placeholder="Main Campus" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Code *</label>
          <input name="code" required placeholder="MAIN" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Phone</label>
          <input name="phone" placeholder="+92-42-0000000" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Address</label>
          <input name="address" placeholder="Street & city" className={inputCls} />
        </div>
      </div>
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Saving..." : "Add branch"}
      </button>
    </form>
  );
}

export function DeleteBranchButton({ id, name }: { id: string; name: string }) {
  return (
    <DeleteButton
      confirmMessage={`Delete branch "${name}"? Batches/students linked to it will prevent deletion.`}
      onDelete={() => deleteBranchAction(id)}
    />
  );
}

export function TeacherForm({
  branches,
}: {
  branches: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(createTeacherAction, INITIAL);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className={labelCls}>Full name *</label>
          <input name="full_name" required placeholder="Ali Raza" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Email *</label>
          <input
            name="email"
            type="email"
            required
            placeholder="teacher@example.com"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Temporary password *</label>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Min 8 characters"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Branch *</label>
          <select name="branch_id" required className={inputCls}>
            <option value="">Select branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Phone</label>
          <input name="phone" placeholder="+92-300-0000000" className={inputCls} />
        </div>
      </div>
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Creating..." : "Create teacher account"}
      </button>
    </form>
  );
}

export function ToggleTeacherButton({
  id,
  isActive,
}: {
  id: string;
  isActive: boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await toggleTeacherActiveAction(id, !isActive);
          if (res.error) window.alert(res.error);
        })
      }
      className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
    >
      {pending ? "..." : isActive ? "Deactivate" : "Activate"}
    </button>
  );
}

export function BatchForm({
  branches,
  teachers,
}: {
  branches: { id: string; name: string }[];
  teachers: { id: string; full_name: string }[];
}) {
  const [state, action, pending] = useActionState(createBatchAction, INITIAL);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelCls}>Batch name *</label>
          <input name="name" required placeholder="Grade 10 Math A" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Subject</label>
          <input name="subject" placeholder="Mathematics" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Branch *</label>
          <select name="branch_id" required className={inputCls}>
            <option value="">Select branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Assigned teacher</label>
          <select name="teacher_id" className={inputCls}>
            <option value="">Unassigned</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Saving..." : "Add batch"}
      </button>
    </form>
  );
}

export function DeleteBatchButton({ id, name }: { id: string; name: string }) {
  return (
    <DeleteButton
      confirmMessage={`Delete batch "${name}"?`}
      onDelete={() => deleteBatchAction(id)}
    />
  );
}

export function ParentForm({
  branches,
}: {
  branches: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(createParentAction, INITIAL);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelCls}>Full name *</label>
          <input name="full_name" required placeholder="Tariq Mahmood" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Email *</label>
          <input
            name="email"
            type="email"
            required
            placeholder="parent@example.com"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Phone</label>
          <input name="phone" placeholder="+92-301-0000000" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Branch *</label>
          <select name="branch_id" required className={inputCls}>
            <option value="">Select branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Saving..." : "Add parent"}
      </button>
    </form>
  );
}

export function DeleteParentButton({ id, name }: { id: string; name: string }) {
  return (
    <DeleteButton
      confirmMessage={`Delete parent "${name}"?`}
      onDelete={() => deleteParentAction(id)}
    />
  );
}

export function StudentForm({
  branches,
  batches,
  parents,
}: {
  branches: { id: string; name: string }[];
  batches: { id: string; name: string; branch_id: string }[];
  parents: { id: string; full_name: string; email: string }[];
}) {
  const [state, action, pending] = useActionState(createStudentAction, INITIAL);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className={labelCls}>Full name *</label>
          <input name="full_name" required placeholder="Zain Tariq" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Email (for class reminders) *</label>
          <input
            name="email"
            type="email"
            required
            placeholder="student@example.com"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Roll number</label>
          <input name="roll_number" placeholder="MAIN-105" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Branch *</label>
          <select name="branch_id" required className={inputCls}>
            <option value="">Select branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Batch *</label>
          <select name="batch_id" required className={inputCls}>
            <option value="">Select batch</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Parent *</label>
          <select name="parent_id" required className={inputCls}>
            <option value="">Select parent</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.email})
              </option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Enrolling..." : "Enroll student"}
      </button>
    </form>
  );
}

export function DeleteStudentButton({ id, name }: { id: string; name: string }) {
  return (
    <DeleteButton
      confirmMessage={`Delete student "${name}"?`}
      onDelete={() => deleteStudentAction(id)}
    />
  );
}

export function TimetableForm({
  branches,
  batches,
  teachers,
}: {
  branches: { id: string; name: string }[];
  batches: { id: string; name: string }[];
  teachers: { id: string; full_name: string }[];
}) {
  const [state, action, pending] = useActionState(createTimetableAction, INITIAL);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelCls}>Branch *</label>
          <select name="branch_id" required className={inputCls}>
            <option value="">Select branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Batch *</label>
          <select name="batch_id" required className={inputCls}>
            <option value="">Select batch</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Teacher *</label>
          <select name="teacher_id" required className={inputCls}>
            <option value="">Select teacher</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Day *</label>
          <select name="day_of_week" required className={inputCls}>
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <option key={d} value={d}>
                {getDayName(d)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Start time (PKT) *</label>
          <input name="start_time" type="time" required className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>End time (PKT) *</label>
          <input name="end_time" type="time" required className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Room</label>
          <input name="room" placeholder="Room 101" className={inputCls} />
        </div>
      </div>
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Adding..." : "Add timetable slot"}
      </button>
    </form>
  );
}

export function DeleteTimetableButton({ id }: { id: string }) {
  return (
    <DeleteButton
      confirmMessage="Delete this timetable slot?"
      onDelete={() => deleteTimetableAction(id)}
    />
  );
}
